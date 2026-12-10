import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';

import { MESSAGES } from '../../common/constants/messages.constants';
import { isPgError, PG_ERROR } from '../../common/utils/postgres-error.util';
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
    const alreadyRegistered = await this.findAlreadyRegistered(projectId, recordedBy, dto.id);
    if (alreadyRegistered) return alreadyRegistered;

    try {
      return await this.photoStorage.withWrittenFiles(photos, (fileNames) =>
        this.dataSource.transaction((manager) =>
          this.saveWithPhotos(manager, projectId, recordedBy, dto, photos, fileNames),
        ),
      );
    } catch (error) {
      // Dos reintentos simultáneos con el mismo id: el segundo choca con la PK y devuelve el primero.
      const registered = isPgError(error, PG_ERROR.UNIQUE_VIOLATION)
        ? await this.findAlreadyRegistered(projectId, recordedBy, dto.id)
        : null;
      if (registered) return registered;
      throw error;
    }
  }

  // Un id repetido solo es válido como reintento del mismo autor en la misma obra.
  private async findAlreadyRegistered(
    projectId: string,
    recordedBy: User,
    progressId: string | undefined,
  ): Promise<ProgressEntryResponse | null> {
    if (!progressId) return null;

    const existing = await this.progressEntryLookup.findWithOwner(progressId, this.dataSource.manager);
    if (!existing) return null;
    if (existing.project.id !== projectId || existing.recordedBy.id !== recordedBy.id) {
      throw new ConflictException(MESSAGES.COMMON.ALREADY_EXISTS);
    }
    return this.progressEntryLookup.getResponse(projectId, progressId, this.dataSource.manager);
  }

  private async saveWithPhotos(
    manager: EntityManager,
    projectId: string,
    recordedBy: User,
    dto: CreateProgressEntryDto,
    photos: Express.Multer.File[],
    fileNames: string[],
  ): Promise<ProgressEntryResponse> {
    const progressId = await this.insertEntry(manager, projectId, recordedBy, dto);
    if (fileNames.length) {
      await manager.save(ProgressPhoto, toProgressPhotoRows(progressId, photos, fileNames));
    }
    return this.progressEntryLookup.getResponse(projectId, progressId, manager);
  }

  // insert y no save: un id repetido debe chocar con la PK, nunca actualizar el avance existente.
  private async insertEntry(
    manager: EntityManager,
    projectId: string,
    recordedBy: User,
    dto: CreateProgressEntryDto,
  ): Promise<string> {
    const recordedAt = new Date(dto.recordedAt);
    const project = await this.projectAccessLookup.assertActiveForUpdate(projectId, manager);
    validateRecordedAt(recordedAt, project.startDate);

    const budgetItem = await this.budgetLookup.findItemForProject(projectId, dto.budgetItemId, manager);
    if (!budgetItem) {
      throw new NotFoundException(MESSAGES.RULES.BUDGET_ITEM_NOT_FOUND);
    }

    const progressId = dto.id ?? randomUUID();
    await manager.insert(ProgressEntry, {
      id: progressId,
      project: { id: projectId },
      budgetItem: { id: budgetItem.id },
      recordedBy: { id: recordedBy.id },
      quantity: dto.quantity,
      recordedAt,
      notes: dto.notes?.trim() || null,
      latitude: dto.latitude,
      longitude: dto.longitude,
    });
    return progressId;
  }
}
