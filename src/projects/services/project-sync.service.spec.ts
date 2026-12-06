import { Between } from 'typeorm';
import type { EntityManager } from 'typeorm';

import { Project } from '../entities/project.entity';
import type { ProjectSyncClock } from '../sync/project-sync-clock';
import { ProjectSyncService } from './project-sync.service';

const contractorId = 'contractor-id';
const checkpoint = new Date('2026-12-05T14:00:00.000Z');
const order = { createdAt: 'DESC', id: 'DESC' };

function setup() {
  const manager = { find: jest.fn().mockResolvedValue([]) };
  const clock = {
    run: (_id: string, work: (manager: EntityManager, cutoff: Date) => Promise<unknown>) =>
      work(manager as unknown as EntityManager, checkpoint),
  } as unknown as ProjectSyncClock;
  return { manager, service: new ProjectSyncService(clock) };
}

describe('ProjectSyncService', () => {
  it.each([undefined, '2026-12-06T13:00:00.000Z'])(
    'returns a complete active list when the checkpoint is absent or ahead: %s',
    async (since) => {
      const { manager, service } = setup();
      await expect(service.syncList(contractorId, since)).resolves.toEqual({
        projects: [], mode: 'full', nextSince: checkpoint,
      });
      expect(manager.find).toHaveBeenCalledWith(Project, {
        where: { contractor: { id: contractorId }, isActive: true },
        order,
      });
    },
  );

  it('includes changes at both boundaries without excluding inactive projects', async () => {
    const { manager, service } = setup();
    const since = '2026-12-05T13:00:00.000Z';
    await expect(service.syncList(contractorId, since)).resolves.toEqual({
      projects: [], mode: 'delta', nextSince: checkpoint,
    });
    expect(manager.find).toHaveBeenCalledWith(Project, {
      where: { contractor: { id: contractorId }, updatedAt: Between(new Date(since), checkpoint) },
      order,
    });
  });
});
