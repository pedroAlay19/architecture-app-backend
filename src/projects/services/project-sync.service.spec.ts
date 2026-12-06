import { Between } from 'typeorm';
import type { Repository } from 'typeorm';

import type { Project } from '../entities/project.entity';
import { ProjectSyncService } from './project-sync.service';

const contractorId = 'contractor-id';
const checkpoint = new Date('2026-12-05T14:00:00.000Z');
const order = { createdAt: 'DESC', id: 'DESC' };
const select = { id: true, name: true, location: true, status: true, isActive: true, createdAt: true };

function setup() {
  const repository = {
    find: jest.fn().mockResolvedValue([]),
    query: jest.fn().mockResolvedValue([{ nextSince: checkpoint }]),
  };
  return { repository, service: new ProjectSyncService(repository as unknown as Repository<Project>) };
}

describe('ProjectSyncService', () => {
  it.each([undefined, '2026-12-06T13:00:00.000Z'])(
    'returns a complete active list when the checkpoint is absent or ahead: %s',
    async (since) => {
      const { repository, service } = setup();
      await expect(service.syncList(contractorId, since)).resolves.toEqual({
        projects: [], mode: 'full', nextSince: checkpoint,
      });
      expect(repository.find).toHaveBeenCalledWith({
        where: { contractor: { id: contractorId }, isActive: true },
        order, select,
      });
    },
  );

  it('includes changes at both boundaries without excluding inactive projects', async () => {
    const { repository, service } = setup();
    const since = '2026-12-05T13:00:00.000Z';
    await expect(service.syncList(contractorId, since)).resolves.toEqual({
      projects: [], mode: 'delta', nextSince: checkpoint,
    });
    expect(repository.find).toHaveBeenCalledWith({
      where: { contractor: { id: contractorId }, updatedAt: Between(new Date(since), checkpoint) },
      order, select,
    });
  });
});
