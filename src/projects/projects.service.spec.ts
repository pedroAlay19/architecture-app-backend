import { BadRequestException, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Between, DataSource, ILike, MoreThan, type EntityManager, type Repository } from 'typeorm';
import { User } from '../auth/entities/user.entity';
import type { BudgetLookup } from '../budget/lookups/budget.lookup';
import { BudgetCategory } from '../budget/entities/budget-category.entity';
import { BudgetItem } from '../budget/entities/budget-item.entity';
import { FindProjectsQueryDto } from './dto/find-projects-query.dto';
import { Project, ProjectStatus } from './entities/project.entity';
import { ProjectsService } from './projects.service';
import type { ProjectSyncClock } from './sync/project-sync-clock';

const contractor = { id: 'contractor-id' } as User;
const listOrder = { createdAt: 'DESC', id: 'DESC' };
const checkpoint = new Date('2026-12-05T14:00:00.000Z');

function setup() {
  const repository = {
    find: jest.fn().mockResolvedValue([]),
    findAndCount: jest.fn().mockResolvedValue([[], 21]),
    update: jest.fn().mockResolvedValue({ affected: 1 }),
    existsBy: jest.fn().mockResolvedValue(true),
  };
  const service = new ProjectsService(
    repository as unknown as Repository<Project>,
    {} as BudgetLookup,
    {
      run: (_id: string, work: (manager: EntityManager, cutoff: Date) => Promise<unknown>) =>
        work(repository as unknown as EntityManager, checkpoint),
    } as unknown as ProjectSyncClock,
  );
  return { repository, service };
}

describe('ProjectsService list', () => {
  it('returns a complete active list with a checkpoint for the first sync', async () => {
    const { repository, service } = setup();
    await expect(service.syncList(contractor.id, new FindProjectsQueryDto())).resolves.toEqual({
      projects: [], mode: 'full', nextSince: checkpoint,
    });
    expect(repository.find).toHaveBeenCalledWith(Project, {
      where: { contractor: { id: contractor.id }, isActive: true },
      order: listOrder,
    });
  });

  it('includes changes at both boundaries without excluding inactive projects', async () => {
    const { repository, service } = setup();
    const since = '2026-12-05T13:00:00.000Z';
    await expect(service.syncList(contractor.id, plainToInstance(FindProjectsQueryDto, { since })))
      .resolves.toEqual({ projects: [], mode: 'delta', nextSince: checkpoint });
    expect(repository.find).toHaveBeenCalledWith(Project, {
      where: { contractor: { id: contractor.id }, updatedAt: Between(new Date(since), checkpoint) },
      order: listOrder,
    });
  });

  it('returns a complete list when the stored checkpoint is ahead of the server', async () => {
    const { service } = setup();
    const since = '2026-12-06T13:00:00.000Z';
    await expect(service.syncList(contractor.id, plainToInstance(FindProjectsQueryDto, { since })))
      .resolves.toEqual({ projects: [], mode: 'full', nextSince: checkpoint });
  });
  it('transforms URL parameters, validates them, and keeps omitted pagination optional', async () => {
    const query = plainToInstance(FindProjectsQueryDto, { search: '   Manta  ', limit: '20', status: 'all' });
    expect(query).toMatchObject({ search: 'Manta', limit: 20, status: 'all' });
    expect(query.page).toBeUndefined();
    expect(query.pagination).toEqual({ page: 1, limit: 20, skip: 0 });
    expect(new FindProjectsQueryDto().pagination).toBeUndefined();
    expect(await validate(query)).toEqual([]);
    const invalid = plainToInstance(FindProjectsQueryDto, { limit: '101', from: '2026-02-30' });
    expect((await validate(invalid)).map(({ property }) => property)).toEqual(expect.arrayContaining(['limit', 'from']));
  });

  it('keeps the unpaginated response and lists only active projects by default', async () => {
    const { repository, service } = setup();
    await expect(service.findAll(contractor, new FindProjectsQueryDto())).resolves.toEqual([]);
    expect(repository.find).toHaveBeenCalledWith({
      where: { contractor: { id: contractor.id }, isActive: true },
      order: listOrder,
    });
  });

  it('scopes all search alternatives to the owner and paginates the filtered result', async () => {
    const { repository, service } = setup();
    const data = await service.findAll(contractor, plainToInstance(FindProjectsQueryDto, {
      status: ProjectStatus.COMPLETED,
      active: 'inactive',
      search: 'Manta',
      page: 2,
    }));
    const filters = {
      contractor: { id: contractor.id },
      isActive: false,
      status: ProjectStatus.COMPLETED,
    };
    expect(repository.findAndCount).toHaveBeenCalledWith({
      where: ['name', 'location', 'client'].map((field) => ({ ...filters, [field]: ILike('%Manta%') })),
      order: listOrder,
      skip: 10,
      take: 10,
    });
    expect(data).toEqual({ data: [], metadata: { total: 21, page: 2, limit: 10, totalPages: 3 } });
  });

  it('includes both activity states and project statuses when reading changes', async () => {
    const { repository, service } = setup();
    const since = '2026-12-05T13:00:00.000Z';
    await service.findAll(contractor, plainToInstance(FindProjectsQueryDto, { status: 'all', since }));
    expect(repository.find).toHaveBeenCalledWith({
      where: { contractor: { id: contractor.id }, updatedAt: MoreThan(new Date(since)) },
      order: listOrder,
    });
  });

  it('filters by the inclusive project start date range and allows any activity state', async () => {
    const { repository, service } = setup();
    await service.findAll(contractor, plainToInstance(FindProjectsQueryDto, { active: 'all', from: '2026-01-01', to: '2026-01-31' }));
    expect(repository.find).toHaveBeenCalledWith({
      where: { contractor: { id: contractor.id }, startDate: Between('2026-01-01', '2026-01-31') },
      order: listOrder,
    });
    await expect(service.findAll(contractor, plainToInstance(FindProjectsQueryDto, { from: '2026-02-01', to: '2026-01-31' })))
      .rejects.toBeInstanceOf(BadRequestException);
  });

  it.each([{ page: 1 }, { active: 'active' as const }, { status: ProjectStatus.COMPLETED }])(
    'rejects filters that would make the change list incomplete: %j',
    async (filters) => {
      const { repository, service } = setup();
      await expect(service.findAll(contractor, plainToInstance(FindProjectsQueryDto, {
        ...filters, since: '2026-12-05T13:00:00.000Z',
      }))).rejects.toBeInstanceOf(BadRequestException);
      expect(repository.find).not.toHaveBeenCalled();
    },
  );
});

describe('ProjectsService remove', () => {
  it('generates a conditional SQL update that advances the modification timestamp', async () => {
    class ProjectMetadataSource extends DataSource {
      loadMetadata() {
        return this.buildMetadatas();
      }
    }

    const source = new ProjectMetadataSource({
      type: 'postgres',
      entities: [User, Project, BudgetCategory, BudgetItem],
    });
    await source.loadMetadata();

    const [sql, parameters] = source.createQueryBuilder()
      .update(Project)
      .set({ isActive: false, updatedAt: checkpoint })
      .where({ id: 'project-id', contractor: { id: contractor.id }, isActive: true })
      .getQueryAndParameters();

    expect(sql).toContain('"updatedAt" = $2');
    expect(sql).toMatch(/WHERE .*"contractorId" = .*"isActive" =/);
    expect(parameters).toEqual([false, checkpoint, 'project-id', contractor.id, true]);
  });

  it('only deactivates an active project belonging to the contractor', async () => {
    const { repository, service } = setup();
    await service.remove('project-id', contractor);
    expect(repository.update).toHaveBeenCalledWith(
      Project,
      { id: 'project-id', contractor: { id: contractor.id }, isActive: true },
      { isActive: false, updatedAt: checkpoint },
    );
    expect(repository.existsBy).not.toHaveBeenCalled();
  });

  it('accepts a repeated deletion of an owned project and rejects a missing or foreign one', async () => {
    const { repository, service } = setup();
    repository.update.mockResolvedValue({ affected: 0 });
    await expect(service.remove('project-id', contractor)).resolves.toBeUndefined();
    expect(repository.existsBy).toHaveBeenCalledWith(Project, { id: 'project-id', contractor: { id: contractor.id } });
    repository.existsBy.mockResolvedValue(false);
    await expect(service.remove('project-id', contractor)).rejects.toBeInstanceOf(NotFoundException);
  });
});
