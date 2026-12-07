import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';

import { MESSAGES } from '../../common/constants/messages.constants';
import { ProjectAccessLookup } from '../../projects/lookups/project-access.lookup';
import { ProgressEntry } from '../entities/progress-entry.entity';

@Injectable()
export class VoidProgressEntryUseCase {
  constructor(
    private readonly dataSource: DataSource,
    private readonly projectAccessLookup: ProjectAccessLookup,
  ) {}

  execute(projectId: string, progressId: string): Promise<void> {
    return this.dataSource.transaction(async (manager: EntityManager) => {
      await this.projectAccessLookup.assertActiveForUpdate(projectId, manager);
      const projectEntry = { id: progressId, project: { id: projectId } };
      const result = await manager.update(
        ProgressEntry,
        { ...projectEntry, isActive: true },
        { isActive: false },
      );
      if (result.affected) return;
      // Repetir la anulación responde bien; un avance que no existe en la obra es 404.
      if (!await manager.exists(ProgressEntry, { where: projectEntry })) {
        throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);
      }
    });
  }
}
