import { Injectable, NotFoundException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';

import { MESSAGES } from '../../common/constants/messages.constants';
import { ProgressEntry } from '../entities/progress-entry.entity';
import type { ProgressEntryResponse } from '../interfaces/progress-entry-response.interface';
import { toProgressEntryResponse } from '../mappers/progress-entry.mapper';

export const PROGRESS_ENTRY_RELATIONS = { budgetItem: true, recordedBy: true, photos: true } as const;

// Lecturas de un avance dentro de la transacción de un caso de uso del módulo.
@Injectable()
export class ProgressEntryLookup {
  findActiveInProject(
    projectId: string,
    progressId: string,
    manager: EntityManager,
    lock = false,
  ): Promise<ProgressEntry | null> {
    return manager.findOne(ProgressEntry, {
      where: { id: progressId, project: { id: projectId }, isActive: true },
      ...(lock && { lock: { mode: 'pessimistic_write' as const } }),
    });
  }

  findWithOwner(progressId: string, manager: EntityManager): Promise<ProgressEntry | null> {
    return manager.findOne(ProgressEntry, {
      where: { id: progressId },
      relations: { project: true, recordedBy: true },
    });
  }

  async getResponse(projectId: string, progressId: string, manager: EntityManager): Promise<ProgressEntryResponse> {
    const entry = await manager.findOne(ProgressEntry, {
      where: { id: progressId },
      relations: PROGRESS_ENTRY_RELATIONS,
    });
    if (!entry) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);
    return toProgressEntryResponse(projectId, entry);
  }
}
