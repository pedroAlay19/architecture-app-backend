import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import type { Repository } from 'typeorm';

import { User } from '../../auth/entities/user.entity';
import { BudgetCategory } from '../../budget/entities/budget-category.entity';
import { BudgetItem } from '../../budget/entities/budget-item.entity';
import type { BudgetLookup } from '../../budget/lookups/budget.lookup';
import { Project } from '../entities/project.entity';
import { AddProjectSyncClock1796587200000 } from '../migrations/1796587200000-add-project-sync-clock';
import { DropProjectSyncClock1796673600000 } from '../migrations/1796673600000-drop-project-sync-clock';
import { ProjectsService } from '../projects.service';
import { ProjectSyncService } from '../services/project-sync.service';

const url = process.env.PROJECT_SYNC_TEST_DATABASE_URL;
const describePostgres = url ? describe : describe.skip;

describePostgres('project synchronization on PostgreSQL', () => {
  const schema = 'project_sync_' + randomUUID().replace(/-/g, '');
  let admin: DataSource;
  let source: DataSource;
  let service: ProjectsService;
  let syncService: ProjectSyncService;
  let projects: Repository<Project>;
  let contractor: User;

  beforeAll(async () => {
    admin = await new DataSource({ type: 'postgres', url }).initialize();
    await admin.query('CREATE SCHEMA ' + schema);
    source = await new DataSource({
      type: 'postgres', url, schema,
      extra: { options: '-c search_path=' + schema },
      entities: [User, Project, BudgetCategory, BudgetItem],
      migrations: [AddProjectSyncClock1796587200000, DropProjectSyncClock1796673600000],
      migrationsRun: true,
      synchronize: true,
    }).initialize();

    projects = source.getRepository(Project);
    service = new ProjectsService(projects, {} as BudgetLookup);
    syncService = new ProjectSyncService(projects);
    contractor = await source.getRepository(User).save({
      email: 'sync@example.invalid', fullName: 'Test User', password: 'fixture',
    });
  });

  afterAll(async () => {
    if (source?.isInitialized) await source.destroy();
    if (admin?.isInitialized) {
      try {
        await admin.query('DROP SCHEMA IF EXISTS ' + schema + ' CASCADE');
      } finally {
        await admin.destroy();
      }
    }
  });

  it('includes a deactivation in the next batch and excludes it from a full list', async () => {
    const { id } = await service.create({
      name: 'Obra', location: 'Manta', client: 'Cliente',
      startDate: '2026-12-05', durationDays: 10, totalBudget: 100,
    }, contractor);
    const initial = await syncService.syncList(contractor.id);
    expect(initial.projects).toEqual([expect.objectContaining({ id, isActive: true })]);

    await service.remove(id, contractor);

    const delta = await syncService.syncList(contractor.id, initial.nextSince.toISOString());
    expect(delta.mode).toBe('delta');
    expect(delta.projects).toEqual([expect.objectContaining({ id, isActive: false })]);
    await expect(syncService.syncList(contractor.id)).resolves.toMatchObject({ projects: [] });
    const [{ relation }] = await source.query("SELECT to_regclass('project_sync_clocks') AS relation");
    expect(relation).toBeNull();
  });

  it('returns new and edited projects after the previous checkpoint', async () => {
    const input = {
      name: 'Obra', location: 'Manta', client: 'Cliente',
      startDate: '2026-12-05', durationDays: 10, totalBudget: 100,
    };
    const { id } = await service.create(input, contractor);
    const initial = await syncService.syncList(contractor.id);
    const project = await projects.findOneByOrFail({ id });

    await service.update(project, { name: 'Obra editada' });
    const created = await service.create({ ...input, name: 'Obra nueva' }, contractor);

    const delta = await syncService.syncList(contractor.id, initial.nextSince.toISOString());
    expect(delta.projects).toHaveLength(2);
    expect(delta.projects).toEqual(expect.arrayContaining([
      expect.objectContaining({ id, name: 'Obra editada', isActive: true }),
      expect.objectContaining({ id: created.id, name: 'Obra nueva', isActive: true }),
    ]));
  });
});
