import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';

import { MESSAGES } from '../../common/constants/messages.constants';
import { BudgetLookup } from '../../budget/lookups/budget.lookup';
import { ProjectAccessLookup } from '../../projects/lookups/project-access.lookup';
import { ProgressEntry } from '../entities/progress-entry.entity';
import { CreateProgressEntryDto } from '../dto/create-progress-entry.dto';
import type { User } from '../../auth/entities/user.entity';
import type { ProgressEntryResponse } from '../interfaces/progress-entry-response.interface';
import { ProgressEntryLookup } from '../lookups/progress-entry.lookup';
import { validateLocationCoordinates } from '../utils/validate-location-coordinates';
import { validateRecordedAt } from '../utils/validate-recorded-at';

@Injectable()
export class RegisterProgressEntryUseCase {
  constructor(
    private readonly dataSource: DataSource,
    private readonly projectAccessLookup: ProjectAccessLookup,
    private readonly budgetLookup: BudgetLookup,
    private readonly progressEntryLookup: ProgressEntryLookup,
  ) {}

  async execute(
    projectId: string,
    recordedBy: User,
    dto: CreateProgressEntryDto,
  ): Promise<ProgressEntryResponse> {
    validateLocationCoordinates(dto.latitude, dto.longitude);
    const recordedAt = new Date(dto.recordedAt);

    return this.dataSource.transaction(async (manager: EntityManager) => {
      const project = await this.projectAccessLookup.assertActiveForUpdate(projectId, manager);
      validateRecordedAt(recordedAt, project.startDate);

      const budgetItem = await this.budgetLookup.findItemForProject(
        projectId,
        dto.budgetItemId,
        manager,
      );
      if (!budgetItem) {
        throw new NotFoundException(MESSAGES.RULES.BUDGET_ITEM_NOT_FOUND);
      }

      const entry = manager.create(ProgressEntry, {
        project: { id: projectId },
        budgetItem: { id: budgetItem.id },
        recordedBy: { id: recordedBy.id },
        quantity: dto.quantity,
        recordedAt,
        notes: dto.notes?.trim() || null,
        latitude: dto.latitude ?? null,
        longitude: dto.longitude ?? null,
      });
      const saved: ProgressEntry = await manager.save(entry);

      return this.progressEntryLookup.getResponse(saved.id, manager);
    });
  }
}
