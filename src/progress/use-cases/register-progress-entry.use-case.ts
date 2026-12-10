import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';

import { MESSAGES } from '../../common/constants/messages.constants';
import { BudgetLookup } from '../../budget/lookups/budget.lookup';
import { ProjectAccessLookup } from '../../projects/lookups/project-access.lookup';
import { ProgressEntry } from '../entities/progress-entry.entity';
import { ProgressPhoto } from '../entities/progress-photo.entity';
import { CreateProgressEntryDto } from '../dto/create-progress-entry.dto';
import type { User } from '../../auth/entities/user.entity';
import type { ProgressEntryResponse } from '../interfaces/progress-entry-response.interface';
import { ProgressEntryLookup } from '../lookups/progress-entry.lookup';
import { PhotoStorageService } from '../services/photo-storage.service';
import { assertPhotoLimit, toProgressPhotoRows } from '../utils/progress-photo-rows';
import { validateRecordedAt } from '../utils/validate-recorded-at';

// El avance y sus fotos se guardan juntos: o queda completo o no queda nada.
@Injectable()
export class RegisterProgressEntryUseCase {
  constructor(
    private readonly dataSource: DataSource,
    private readonly projectAccessLookup: ProjectAccessLookup,
    private readonly budgetLookup: BudgetLookup,
    private readonly progressEntryLookup: ProgressEntryLookup,
    private readonly photoStorage: PhotoStorageService,
  ) {}

  async execute(
    projectId: string,
    recordedBy: User,
    dto: CreateProgressEntryDto,
    photos: Express.Multer.File[],
  ): Promise<ProgressEntryResponse> {
    assertPhotoLimit(photos.length);

    return this.photoStorage.withWrittenFiles(photos, (fileNames) =>
      this.dataSource.transaction(async (manager: EntityManager) => {
        const saved = await this.saveEntry(manager, projectId, recordedBy, dto);
        if (fileNames.length) {
          await manager.save(ProgressPhoto, toProgressPhotoRows(saved.id, photos, fileNames));
        }
        return this.progressEntryLookup.getResponse(projectId, saved.id, manager);
      }),
    );
  }

  private async saveEntry(
    manager: EntityManager,
    projectId: string,
    recordedBy: User,
    dto: CreateProgressEntryDto,
  ): Promise<ProgressEntry> {
    const recordedAt = new Date(dto.recordedAt);
    const project = await this.projectAccessLookup.assertActiveForUpdate(projectId, manager);
    validateRecordedAt(recordedAt, project.startDate);

    const budgetItem = await this.budgetLookup.findItemForProject(projectId, dto.budgetItemId, manager);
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
      latitude: dto.latitude,
      longitude: dto.longitude,
    });
    return manager.save(entry);
  }
}
