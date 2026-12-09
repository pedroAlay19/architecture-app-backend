import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';

import { MESSAGES } from '../../common/constants/messages.constants';
import { ProjectAccessLookup } from '../../projects/lookups/project-access.lookup';
import { UpdateProgressEntryDto } from '../dto/update-progress-entry.dto';
import { ProgressEntry } from '../entities/progress-entry.entity';
import type { ProgressEntryResponse } from '../interfaces/progress-entry-response.interface';
import { ProgressEntryLookup } from '../lookups/progress-entry.lookup';
import { toProgressChanges } from '../utils/to-progress-changes';
import { validateLocationCoordinates } from '../utils/validate-location-coordinates';
import { validateRecordedAt } from '../utils/validate-recorded-at';

@Injectable()
export class UpdateProgressEntryUseCase {
  constructor(
    private readonly dataSource: DataSource,
    private readonly projectAccessLookup: ProjectAccessLookup,
    private readonly progressEntryLookup: ProgressEntryLookup,
  ) {}

  async execute(
    projectId: string,
    progressId: string,
    dto: UpdateProgressEntryDto,
  ): Promise<ProgressEntryResponse> {
    validateLocationCoordinates(dto.latitude, dto.longitude);
    const changes = toProgressChanges(dto);

    return this.dataSource.transaction(async (manager: EntityManager) => {
      const project = await this.projectAccessLookup.assertActiveForUpdate(projectId, manager);
      if (changes.recordedAt) validateRecordedAt(changes.recordedAt, project.startDate);

      const existing = await this.progressEntryLookup.findActiveInProject(projectId, progressId, manager);
      if (!existing) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);

      if (Object.keys(changes).length) {
        await manager.update(ProgressEntry, { id: progressId, isActive: true }, changes);
      }
      return this.progressEntryLookup.getResponse(projectId, progressId, manager);
    });
  }
}
