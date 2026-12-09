import { Global, Module } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Workbook } from 'exceljs';
import type { Server } from 'node:http';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { User } from '../auth/entities/user.entity';
import { MESSAGES } from '../common/constants/messages.constants';
import { ResponseInterceptor } from '../common/interceptors/response.interceptor';
import { DtoValidationPipe } from '../common/pipes/dto-validation.pipe';
import { Project } from '../projects/entities/project.entity';
import { ProjectsModule } from '../projects/projects.module';
import { BudgetCategory } from './entities/budget-category.entity';
import { BudgetItem } from './entities/budget-item.entity';

const ownerId = '50659893-4583-4018-8d59-3d913811e645';
const otherUserId = '0464aec3-9563-4925-860c-5544c04de17c';
const projectId = 'f784be86-55b2-4760-b574-a49591c06201';
const projectUrl = '/api/projects/' + projectId;
const jwtSecret = 'test-only-secret';

const projectRepository = { findOne: jest.fn(), findAndCount: jest.fn(), find: jest.fn(), query: jest.fn() };
const categoryRepository = { exists: jest.fn(), find: jest.fn(), delete: jest.fn() };
const budgetItemRepository = { findOne: jest.fn() };
const mockManager = { findOne: jest.fn(), count: jest.fn(), create: jest.fn(), save: jest.fn(), update: jest.fn() };
const userRepository = {
  findOneBy: async ({ id }: { id: string }) => ({ id, isActive: true, roles: ['architect'] }),
  findOne: jest.fn(),
};
const repositories = new Map<unknown, unknown>([
  [User, userRepository],
  [Project, projectRepository],
  [BudgetCategory, categoryRepository],
  [BudgetItem, budgetItemRepository],
]);

@Global()
@Module({
  providers: [{
    provide: DataSource,
    useValue: {
      options: { type: 'postgres' },
      entityMetadatas: [],
      getRepository: (entity: unknown) => repositories.get(entity) ?? {},
      transaction: async (execute: (manager: typeof mockManager) => Promise<unknown>) => execute(mockManager),
    },
  }],
  exports: [DataSource],
})
class TestDatabaseModule {}

async function budgetWorkbook(): Promise<Buffer> {
  const workbook = new Workbook();
  const sheet = workbook.addWorksheet('PRESUPUESTO');
  sheet.addRow(['CATEGORIA', 'DESCRIPCION', 'UNIDAD', 'CANTIDAD', 'PRECIO_UNITARIO']);
  sheet.addRow(['Obra civil', 'Excavación', 'M3', 2, 12.5]);
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

describe('Project and budget routes', () => {
  let app: INestApplication;
  let server: Server;
  let ownerToken: string;
  let otherToken: string;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [TestDatabaseModule, ProjectsModule] })
      .overrideProvider(ConfigService)
      .useValue({ get: () => jwtSecret })
      .compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new DtoValidationPipe());
    app.useGlobalInterceptors(new ResponseInterceptor(app.get(Reflector)));
    await app.init();
    server = app.getHttpServer() as Server;
    const jwt = app.get(JwtService);
    ownerToken = jwt.sign({ id: ownerId });
    otherToken = jwt.sign({ id: otherUserId });
  });

  it('returns a sync batch in the response body and validates since', async () => {
    const syncUrl = '/api/projects/sync';
    const checkpoint = new Date('2026-12-05T14:00:00.000Z');
    projectRepository.query.mockResolvedValue([{ nextSince: checkpoint }]);
    projectRepository.find.mockResolvedValue([{ id: projectId, isActive: false }]);

    const response = await request(server).get(syncUrl)
      .set('Authorization', 'Bearer ' + ownerToken)
      .query({ since: '2026-12-05T13:00:00.000Z' })
      .expect(200);
    expect(response.body).toMatchObject({
      data: {
        projects: [{ id: projectId, isActive: false }],
        nextSince: checkpoint.toISOString(),
        mode: 'delta',
      },
    });
    expect(response.headers).not.toHaveProperty('x-projects-sync-until');
    expect(response.headers).not.toHaveProperty('x-projects-sync-mode');

    await request(server).get(syncUrl)
      .set('Authorization', 'Bearer ' + ownerToken)
      .query({ since: 'invalid' })
      .expect(400);
    expect(projectRepository.find).toHaveBeenCalledTimes(1);
  });

  it('returns pagination metadata on the regular project list', async () => {
    projectRepository.findAndCount.mockResolvedValue([[{ id: projectId }], 3]);
    const response = await request(server).get('/api/projects')
      .set('Authorization', 'Bearer ' + ownerToken)
      .query({ page: 2, limit: 1 })
      .expect(200);

    expect(response.body).toMatchObject({
      data: [{ id: projectId }], metadata: { page: 2, limit: 1, total: 3, totalPages: 3 },
    });
    expect(projectRepository.query).not.toHaveBeenCalled();
  });

  afterAll(async () => {
    await app?.close();
  });

  beforeEach(() => {
    jest.resetAllMocks();
    projectRepository.findOne.mockImplementation(async ({ where }: {
      where: { id: string; isActive: boolean; contractor: { id: string } };
    }) => where.id === projectId && where.isActive && where.contractor.id === ownerId
      ? { id: projectId, isActive: true }
      : null);
    categoryRepository.exists.mockResolvedValue(false);
    categoryRepository.find.mockResolvedValue([]);
    mockManager.findOne.mockResolvedValue({ id: projectId });
    mockManager.count.mockResolvedValue(0);
  });

  it('uploads an Excel file for preview on the existing route without saving it', async () => {
    const response = await request(server).post(projectUrl + '/budget/preview')
      .set('Authorization', 'Bearer ' + ownerToken)
      .attach('file', await budgetWorkbook(), 'budget.xlsx')
      .expect(201);

    expect(response.body).toMatchObject({ data: { summary: { categories: 1, items: 1, total: 25 } } });
    expect(mockManager.save).not.toHaveBeenCalled();
  });

  it('rejects preview for a foreign or inactive project and for an existing budget', async () => {
    const file = await budgetWorkbook();
    await request(server).post(projectUrl + '/budget/preview')
      .set('Authorization', 'Bearer ' + otherToken)
      .attach('file', file, 'budget.xlsx')
      .expect(404);
    expect(categoryRepository.exists).not.toHaveBeenCalled();

    projectRepository.findOne.mockResolvedValueOnce(null);
    await request(server).post(projectUrl + '/budget/preview')
      .set('Authorization', 'Bearer ' + ownerToken)
      .attach('file', file, 'budget.xlsx')
      .expect(404);

    categoryRepository.exists.mockResolvedValue(true);
    await request(server).post(projectUrl + '/budget/preview')
      .set('Authorization', 'Bearer ' + ownerToken)
      .attach('file', file, 'budget.xlsx')
      .expect(409);
  });

  it('preserves the existing create and delete routes and the budget on project detail', async () => {
    const item = { id: 'item-id', code: null, description: 'Excavación', unit: 'M3', quantity: 2, unitPrice: 12.5 };
    await request(server).post(projectUrl + '/budget')
      .set('Authorization', 'Bearer ' + ownerToken)
      .send({ categories: [{ name: 'Obra civil', items: [item] }] })
      .expect(201);
    expect(mockManager.findOne).toHaveBeenCalledWith(Project, {
      where: { id: projectId, isActive: true },
      lock: { mode: 'pessimistic_write' },
    });
    expect(mockManager.save).toHaveBeenCalledTimes(1);

    categoryRepository.find.mockResolvedValue([{ id: 'category-id', name: 'Obra civil', items: [item] }]);
    const detail = await request(server).get(projectUrl)
      .set('Authorization', 'Bearer ' + ownerToken)
      .expect(200);
    expect(detail.body).toMatchObject({ data: { budget: { hasBudget: true, total: 25 } } });

    await request(server).delete(projectUrl + '/budget')
      .set('Authorization', 'Bearer ' + ownerToken)
      .expect(200);
    expect(categoryRepository.delete).toHaveBeenCalledWith(['category-id']);
  });

  it('rejects deleting a budget whose items have progress entries', async () => {
    categoryRepository.find.mockResolvedValue([{ id: 'category-id' }]);
    categoryRepository.delete.mockRejectedValueOnce(Object.assign(new Error('restrict'), { code: '23001' }));

    const response = await request(server).delete(projectUrl + '/budget')
      .set('Authorization', 'Bearer ' + ownerToken)
      .expect(409);
    expect(response.body).toMatchObject({ message: MESSAGES.RULES.BUDGET_HAS_PROGRESS });
  });

  it('assigns only a resident created by the architect, by id', async () => {
    const residentId = '6f0b7a3e-1c2d-4e5f-8a9b-0c1d2e3f4a5b';
    const resident = { id: residentId, fullName: 'Residente', email: 'residente@obra.com' };
    mockManager.findOne.mockResolvedValue({ id: projectId });

    await request(server).put(projectUrl + '/resident')
      .set('Authorization', 'Bearer ' + ownerToken)
      .send({ email: 'residente@obra.com' })
      .expect(400);

    userRepository.findOne.mockResolvedValueOnce(null);
    const foreign = await request(server).put(projectUrl + '/resident')
      .set('Authorization', 'Bearer ' + ownerToken)
      .send({ residentId })
      .expect(404);
    expect(foreign.body).toMatchObject({ message: MESSAGES.RULES.RESIDENT_NOT_FOUND });

    userRepository.findOne.mockResolvedValueOnce(resident);
    const assigned = await request(server).put(projectUrl + '/resident')
      .set('Authorization', 'Bearer ' + ownerToken)
      .send({ residentId })
      .expect(200);
    expect(assigned.body).toMatchObject({ data: { id: residentId, fullName: 'Residente' } });
    expect(userRepository.findOne).toHaveBeenLastCalledWith({
      where: expect.objectContaining({ id: residentId, createdBy: { id: ownerId } }),
    });
    expect(mockManager.update).toHaveBeenCalledWith(Project, { id: projectId }, { resident: { id: residentId } });
  });

  it('returns one budget item of the project without quantities or prices', async () => {
    const budgetItemId = 'b0b22f0e-7f5c-4a3a-a3b2-0e6c2e5a7f11';
    budgetItemRepository.findOne
      .mockResolvedValueOnce({ id: budgetItemId, code: '01', description: 'Excavación', unit: 'M3' })
      .mockResolvedValueOnce(null);

    const response = await request(server).get(projectUrl + '/budget/items/' + budgetItemId)
      .set('Authorization', 'Bearer ' + ownerToken)
      .expect(200);
    expect(response.body.data).toEqual({ id: budgetItemId, code: '01', description: 'Excavación', unit: 'M3' });
    expect(budgetItemRepository.findOne).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: budgetItemId, category: { project: { id: projectId } } },
    }));

    await request(server).get(projectUrl + '/budget/items/' + budgetItemId)
      .set('Authorization', 'Bearer ' + ownerToken)
      .expect(404);
  });
});
