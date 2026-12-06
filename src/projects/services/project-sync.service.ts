import { Injectable } from '@nestjs/common';
import { Between } from 'typeorm';

import { PROJECT_LIST_ORDER } from '../constants/project-list.constants';
import { Project } from '../entities/project.entity';
import type { ProjectSyncBatch } from '../interfaces/project-sync-batch.interface';
import { ProjectSyncClock } from '../sync/project-sync-clock';

@Injectable()
export class ProjectSyncService {
  constructor(private readonly syncClock: ProjectSyncClock) {}

  syncList(contractorId: string, since?: string): Promise<ProjectSyncBatch> {
    const previousCheckpoint = since ? new Date(since) : undefined;

    return this.syncClock.run(contractorId, async (manager, nextSince) => {
      const contractor = { id: contractorId };
      const isDelta = previousCheckpoint !== undefined && previousCheckpoint <= nextSince;
      const where = isDelta
        ? { contractor, updatedAt: Between(previousCheckpoint, nextSince) }
        : { contractor, isActive: true };
      const projects = await manager.find(Project, { where, order: PROJECT_LIST_ORDER });
      return { projects, nextSince, mode: isDelta ? 'delta' : 'full' };
    });
  }
}
