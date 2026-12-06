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
import { ResponseInterceptor } from '../common/interceptors/response.interceptor';
import { Project } from '../projects/entities/project.entity';
import { ProjectsModule } from '../projects/projects.module';
import { BudgetCategory } from './entities/budget-category.entity';

const ownerId = '50659893-4583-4018-8d59-3d913811e645';
const otherUserId = '0464aec3-9563-4925-860c-5544c04de17c';
const projectId = 'f784be86-55b2-4760-b574-a49591c06201';
const projectUrl = '/api/projects/' + projectId;
const jwtSecret = 'test-only-secret';

const projectRepository = { findOne: jest.fn() };
const categoryRepository = { exists: jest.fn(), find: jest.fn(), delete: jest.fn() };
const mockManager = { findOne: jest.fn(), count: jest.fn(), create: jest.fn(), save: jest.fn() };
const repositories = new Map<unknown, unknown>([
  [User, { findOneBy: async ({ id }: { id: string }) => ({ id, isActive: true, roles: ['architect'] }) }],
  [Project, projectRepository],
  [BudgetCategory, categoryRepository],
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
    app.useGlobalInterceptors(new ResponseInterceptor(app.get(Reflector)));
    await app.init();
    server = app.getHttpServer() as Server;
    const jwt = app.get(JwtService);
    ownerToken = jwt.sign({ id: ownerId });
    otherToken = jwt.sign({ id: otherUserId });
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
});
