import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import type { Repository } from 'typeorm';

import { User } from '../../auth/entities/user.entity';
import { BudgetCategory } from '../../budget/entities/budget-category.entity';
import { BudgetItem } from '../../budget/entities/budget-item.entity';
import type { BudgetLookup } from '../../budget/lookups/budget.lookup';
import { FindProjectsQueryDto } from '../dto/find-projects-query.dto';
import { Project } from '../entities/project.entity';
import { AddProjectSyncClock1796587200000 } from '../migrations/1796587200000-add-project-sync-clock';
import { ProjectsService } from '../projects.service';
import { ProjectSyncClock } from './project-sync-clock';

const url = process.env.PROJECT_SYNC_TEST_DATABASE_URL;
const describePostgres = url ? describe : describe.skip;

function deferred() {
  let resolve: () => void = () => undefined;
  const promise = new Promise<void>((done) => { resolve = done; });
  return { promise, resolve };
}

describePostgres('project synchronization on PostgreSQL', () => {
  const schema = 'project_sync_' + randomUUID().replace(/-/g, '');
  let admin: DataSource;
  let source: DataSource;
  let clock: ProjectSyncClock;
  let service: ProjectsService;
  let projects: Repository<Project>;
  let contractor: User;

  beforeAll(async () => {
    admin = await new DataSource({ type: 'postgres', url }).initialize();
    await admin.query('CREATE SCHEMA ' + schema);
    source = await new DataSource({
      type: 'postgres', url, schema,
      extra: { options: '-c search_path=' + schema },
      entities: [User, Project, BudgetCategory, BudgetItem],
      migrations: [AddProjectSyncClock1796587200000],
      migrationsRun: true,
      synchronize: true,
    }).initialize();

    projects = source.getRepository(Project);
    clock = new ProjectSyncClock(source);
    service = new ProjectsService(projects, {} as BudgetLookup, clock);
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

  it('includes a deactivation queued during a read in the next batch', async () => {
    const { id } = await service.create({
      name: 'Obra', location: 'Manta', client: 'Cliente',
      startDate: '2026-12-05', durationDays: 10, totalBudget: 100,
    }, contractor);
    const readStarted = deferred();
    const releaseRead = deferred();

    const reading = clock.run(contractor.id, async (manager, checkpoint) => {
      readStarted.resolve();
      await releaseRead.promise;
      const project = await manager.findOneByOrFail(Project, { id });
      return { project, checkpoint };
    });
    await readStarted.promise;
    const deleting = service.remove(id, contractor);
    releaseRead.resolve();
    const [initial] = await Promise.all([reading, deleting]);
    expect(initial.project.isActive).toBe(true);

    const query = Object.assign(new FindProjectsQueryDto(), { since: initial.checkpoint.toISOString() });
    const delta = await service.syncList(contractor.id, query);
    expect(delta.mode).toBe('delta');
    expect(delta.projects).toEqual([expect.objectContaining({ id, isActive: false })]);
    expect(delta.projects[0].updatedAt.getTime()).toBeGreaterThan(initial.checkpoint.getTime());
  });

  it('returns new and edited projects after the previous checkpoint', async () => {
    const input = {
      name: 'Obra', location: 'Manta', client: 'Cliente',
      startDate: '2026-12-05', durationDays: 10, totalBudget: 100,
    };
    const { id } = await service.create(input, contractor);
    const initial = await service.syncList(contractor.id, new FindProjectsQueryDto());
    const project = await projects.findOneByOrFail({ id });

    await service.update(project, { name: 'Obra editada' }, contractor.id);
    const created = await service.create({ ...input, name: 'Obra nueva' }, contractor);

    const query = Object.assign(new FindProjectsQueryDto(), { since: initial.nextSince.toISOString() });
    const delta = await service.syncList(contractor.id, query);
    expect(delta.projects).toHaveLength(2);
    expect(delta.projects).toEqual(expect.arrayContaining([
      expect.objectContaining({ id, name: 'Obra editada', isActive: true }),
      expect.objectContaining({ id: created.id, name: 'Obra nueva', isActive: true }),
    ]));
  });
});
