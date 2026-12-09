import { Global, Module } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { User } from '../auth/entities/user.entity';
import { BudgetCategory } from '../budget/entities/budget-category.entity';
import { BudgetItem } from '../budget/entities/budget-item.entity';
import { AllExceptionsFilter } from '../common/filters/http-exception.filter';
import { ResponseInterceptor } from '../common/interceptors/response.interceptor';
import { DtoValidationPipe } from '../common/pipes/dto-validation.pipe';
import { Project } from '../projects/entities/project.entity';
import { ProgressEntry } from './entities/progress-entry.entity';
import { ProgressModule } from './progress.module';
import { GetProgressFilterOptionsUseCase } from './use-cases/get-progress-filter-options.use-case';

const ownerId = '50659893-4583-4018-8d59-3d913811e645';
const otherUserId = '0464aec3-9563-4925-860c-5544c04de17c';
const projectId = 'f784be86-55b2-4760-b574-a49591c06201';
const progressId = '9f1d6a4e-0b0d-4f0b-9c0e-6a4f1f2b3c4d';
const budgetItemId = 'b0b22f0e-7f5c-4a3a-a3b2-0e6c2e5a7f11';
const projectUrl = '/api/projects/' + projectId + '/progress';

const projectRepository = { findOne: jest.fn() };
const progressRepository = { find: jest.fn(), findOne: jest.fn(), findAndCount: jest.fn(), createQueryBuilder: jest.fn() };
const categoryRepository = { find: jest.fn() };
const budgetItemRepository = { findOne: jest.fn() };
const mockManager = {
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  update: jest.fn(),
  getRepository: jest.fn(),
};
const repositories = new Map<unknown, unknown>([
  [User, { findOneBy: async ({ id }: { id: string }) => ({ id, isActive: true, roles: ['architect'], fullName: 'Usuario' }) }],
  [Project, projectRepository],
  [BudgetCategory, categoryRepository],
  [BudgetItem, budgetItemRepository],
  [ProgressEntry, progressRepository],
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

const budgetItem = {
  id: budgetItemId,
  code: '01',
  description: 'Excavación',
  unit: 'M3',
  quantity: 10,
  unitPrice: 5,
};

const entry = {
  id: progressId,
  project: { id: projectId },
  budgetItem,
  recordedBy: { id: ownerId, fullName: 'Usuario' },
  quantity: 2,
  recordedAt: new Date('2026-12-07T10:00:00.000Z'),
  notes: null,
  latitude: -12.046374,
  longitude: -77.042793,
  isActive: true,
};

describe('Progress routes', () => {
  let app: INestApplication;
  let server: Server;
  let ownerToken: string;
  let otherToken: string;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [TestDatabaseModule, ProgressModule] })
      .overrideProvider(ConfigService)
      .useValue({ get: () => 'test-only-secret' })
      .compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new DtoValidationPipe());
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalInterceptors(new ResponseInterceptor(app.get(Reflector)));
    await app.init();
    server = app.getHttpServer() as Server;
    const jwt = app.get(JwtService);
    ownerToken = jwt.sign({ id: ownerId });
    otherToken = jwt.sign({ id: otherUserId });
  });

  beforeEach(() => {
    jest.resetAllMocks();
    projectRepository.findOne.mockImplementation(async ({ where }: {
      where: { id: string; isActive: boolean; contractor: { id: string } };
    }) => where.id === projectId && where.isActive && where.contractor.id === ownerId
      ? { id: projectId, isActive: true }
      : null);
    categoryRepository.find.mockResolvedValue([]);
    budgetItemRepository.findOne.mockResolvedValue(budgetItem);
    progressRepository.find.mockResolvedValue([entry]);
    progressRepository.findAndCount.mockResolvedValue([[entry], 1]);
    mockManager.findOne.mockImplementation(async (entity: unknown) => {
      if (entity === Project) return { id: projectId, isActive: true, startDate: '2026-01-01' };
      if (entity === ProgressEntry) return entry;
      return null;
    });
    mockManager.create.mockImplementation((_entity: unknown, data: Record<string, unknown>) => ({
      ...data,
      id: progressId,
    }));
    mockManager.save.mockImplementation(async (value: object) => ({ ...value, id: progressId }));
    mockManager.update.mockResolvedValue({ affected: 1 });
    mockManager.getRepository.mockImplementation((entity: unknown) => repositories.get(entity) ?? {});
  });

  it('registers progress in the unit of the budget item with location', async () => {
    const response = await request(server).post(projectUrl)
      .set('Authorization', 'Bearer ' + ownerToken)
      .send({
        budgetItemId,
        quantity: 2,
        recordedAt: '2026-12-07T10:00:00.000Z',
        latitude: -12.046374,
        longitude: -77.042793,
      })
      .expect(201);

    expect(response.body).toMatchObject({
      data: {
        id: progressId,
        budgetItem: { id: budgetItemId, unit: 'M3' },
        quantity: 2,
        latitude: -12.046374,
        longitude: -77.042793,
      },
    });
    expect(mockManager.create).toHaveBeenCalledWith(ProgressEntry, expect.objectContaining({
      project: { id: projectId },
      budgetItem: { id: budgetItemId },
      recordedBy: { id: ownerId },
    }));
    expect(budgetItemRepository.findOne).toHaveBeenCalledWith({
      where: { id: budgetItemId, category: { project: { id: projectId } } },
      relations: { category: true },
    });
  });

  it('rejects an incomplete location and a budget item from another project', async () => {
    await request(server).post(projectUrl)
      .set('Authorization', 'Bearer ' + ownerToken)
      .send({ budgetItemId, quantity: 2, recordedAt: '2026-12-07T10:00:00.000Z', latitude: -12 })
      .expect(400);
    expect(budgetItemRepository.findOne).not.toHaveBeenCalled();

    budgetItemRepository.findOne.mockResolvedValue(null);
    await request(server).post(projectUrl)
      .set('Authorization', 'Bearer ' + ownerToken)
      .send({ budgetItemId, quantity: 2, recordedAt: '2026-12-07T10:00:00.000Z', latitude: -12, longitude: -77 })
      .expect(404);
  });

  it('rejects foreign or inactive projects before consulting progress', async () => {
    await request(server).get(projectUrl)
      .set('Authorization', 'Bearer ' + otherToken)
      .expect(404);
    expect(progressRepository.find).not.toHaveBeenCalled();
  });

  it('lists progress with pagination metadata', async () => {
    const response = await request(server).get(projectUrl)
      .set('Authorization', 'Bearer ' + ownerToken)
      .query({ page: 1, limit: 10, budgetItemId })
      .expect(200);

    expect(response.body).toMatchObject({
      data: [{ id: progressId, budgetItem: { id: budgetItemId, unit: 'M3' } }],
      metadata: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });
  });

  it('summarizes executed quantity per budget item', async () => {
    categoryRepository.find.mockResolvedValue([
      { id: 'category-id', name: 'Obra civil', items: [budgetItem] },
    ]);

    const response = await request(server).get(projectUrl + '/summary')
      .set('Authorization', 'Bearer ' + ownerToken)
      .expect(200);

    expect(response.body).toMatchObject({
      data: {
        categories: [{
          id: 'category-id',
          name: 'Obra civil',
          progressPercent: 20,
          items: [{
            budgetItemId,
            unit: 'M3',
            plannedQuantity: 10,
            executedQuantity: 2,
            remainingQuantity: 8,
            progressPercent: 20,
          }],
        }],
      },
    });
    expect(response.body.data).not.toHaveProperty('progressPercent');
  });

  it('updates and deactivates a progress entry', async () => {
    mockManager.findOne.mockImplementation(async (entity: unknown) => {
      if (entity === Project) return { id: projectId, isActive: true, startDate: '2026-01-01' };
      if (entity === ProgressEntry) return { ...entry, quantity: 4 };
      return null;
    });

    const updated = await request(server).patch(projectUrl + '/' + progressId)
      .set('Authorization', 'Bearer ' + ownerToken)
      .send({ quantity: 4, notes: 'Corrección' })
      .expect(200);
    expect(updated.body).toMatchObject({ data: { id: progressId, quantity: 4 } });
    expect(mockManager.update).toHaveBeenCalledWith(
      ProgressEntry,
      { id: progressId, isActive: true },
      { quantity: 4, notes: 'Corrección' },
    );

    await request(server).delete(projectUrl + '/' + progressId)
      .set('Authorization', 'Bearer ' + ownerToken)
      .expect(200);
    expect(mockManager.update).toHaveBeenCalledWith(
      ProgressEntry,
      { id: progressId, project: { id: projectId }, isActive: true },
      { isActive: false },
    );
  });

  afterAll(async () => {
    await app?.close();
  });

  it('lists filter options with ids and names only, including authors for the architect', async () => {
    categoryRepository.find.mockResolvedValue([
      { id: 'category-id', name: 'Obra civil', items: [{ id: budgetItemId, description: 'Excavación' }] },
    ]);
    const authorsQuery = {
      innerJoin: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      addGroupBy: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([{ id: ownerId, fullName: 'Usuario' }]),
    };
    progressRepository.createQueryBuilder.mockReturnValue(authorsQuery);

    const response = await request(server).get(projectUrl + '/filter-options')
      .set('Authorization', 'Bearer ' + ownerToken)
      .expect(200);

    expect(response.body.data).toEqual({
      categories: [{ id: 'category-id', name: 'Obra civil' }],
      budgetItems: [{ id: budgetItemId, categoryId: 'category-id', description: 'Excavación' }],
      authors: [{ id: ownerId, fullName: 'Usuario' }],
    });
    expect(authorsQuery.where).toHaveBeenCalledWith('project.id = :projectId', { projectId });
  });

  it('does not send authors to a resident', async () => {
    categoryRepository.find.mockResolvedValue([]);
    const useCase = app.get(GetProgressFilterOptionsUseCase);
    const options = await useCase.execute(projectId, { roles: ['resident'] } as User);

    expect(options).toEqual({ categories: [], budgetItems: [] });
    expect(progressRepository.createQueryBuilder).not.toHaveBeenCalled();
  });

  it('returns one active progress entry of the project', async () => {
    progressRepository.findOne.mockResolvedValueOnce(entry).mockResolvedValueOnce(null);

    const response = await request(server).get(projectUrl + '/' + progressId)
      .set('Authorization', 'Bearer ' + ownerToken)
      .expect(200);
    expect(response.body.data).toMatchObject({ id: progressId, budgetItem: { id: budgetItemId }, quantity: 2 });
    expect(progressRepository.findOne).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: progressId, project: { id: projectId }, isActive: true },
    }));

    await request(server).get(projectUrl + '/' + progressId)
      .set('Authorization', 'Bearer ' + ownerToken)
      .expect(404);
  });

  it('lists recordable budget items with the remaining quantity computed by the backend', async () => {
    categoryRepository.find.mockResolvedValue([
      { id: 'category-id', name: 'Obra civil', items: [budgetItem] },
    ]);
    const sumsQuery = {
      innerJoin: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([{ budgetItemId, quantity: '12.5' }]),
    };
    progressRepository.createQueryBuilder.mockReturnValue(sumsQuery);

    const response = await request(server).get(projectUrl + '/budget-items')
      .set('Authorization', 'Bearer ' + ownerToken)
      .query({ budgetItemId, excludeProgressId: progressId })
      .expect(200);

    expect(response.body.data).toEqual([
      { id: budgetItemId, code: '01', description: 'Excavación', unit: 'M3', remainingQuantity: -2.5 },
    ]);
    expect(sumsQuery.andWhere).toHaveBeenCalledWith('entry.id != :excludeProgressId', { excludeProgressId: progressId });
  });
});
