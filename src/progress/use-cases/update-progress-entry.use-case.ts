import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import type { EntityManager } from 'typeorm';

import { MESSAGES } from '../../common/constants/messages.constants';
import { ProjectAccessLookup } from '../../projects/lookups/project-access.lookup';
import { UpdateProgressEntryDto } from '../dto/update-progress-entry.dto';
import { ProgressEntry } from '../entities/progress-entry.entity';
import { ProgressPhoto } from '../entities/progress-photo.entity';
import type { ProgressEntryResponse } from '../interfaces/progress-entry-response.interface';
import { ProgressEntryLookup } from '../lookups/progress-entry.lookup';
import { PhotoStorageService } from '../services/photo-storage.service';
import { assertPhotoLimit, toProgressPhotoRows } from '../utils/progress-photo-rows';
import { toProgressChanges } from '../utils/to-progress-changes';
import { validateLocationCoordinates } from '../utils/validate-location-coordinates';
import { validateRecordedAt } from '../utils/validate-recorded-at';

interface PhotoChanges {
  removedIds: string[];
  added: Express.Multer.File[];
  addedFileNames: string[];
}

// Campos, fotos quitadas y fotos nuevas se aplican en una sola transacción.
@Injectable()
export class UpdateProgressEntryUseCase {
  private readonly logger = new Logger(UpdateProgressEntryUseCase.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly projectAccessLookup: ProjectAccessLookup,
    private readonly progressEntryLookup: ProgressEntryLookup,
    private readonly photoStorage: PhotoStorageService,
  ) {}

  async execute(
    projectId: string,
    progressId: string,
    dto: UpdateProgressEntryDto,
    photos: Express.Multer.File[],
  ): Promise<ProgressEntryResponse> {
    validateLocationCoordinates(dto.latitude, dto.longitude);
    const removedIds = [...new Set(dto.removedPhotoIds ?? [])];

    const { response, removedFileNames } = await this.photoStorage.withWrittenFiles(photos, (addedFileNames) =>
      this.dataSource.transaction((manager) =>
        this.applyChanges(manager, projectId, progressId, dto, { removedIds, added: photos, addedFileNames }),
      ),
    );

    // Los archivos se borran después de confirmar: si falla, queda un archivo huérfano y no una foto rota.
    await this.photoStorage.remove(removedFileNames).catch((error: unknown) => {
      this.logger.error(`Could not remove photo files of progress entry ${progressId}`, error);
    });
    return response;
  }

  private async applyChanges(
    manager: EntityManager,
    projectId: string,
    progressId: string,
    dto: UpdateProgressEntryDto,
    photoChanges: PhotoChanges,
  ): Promise<{ response: ProgressEntryResponse; removedFileNames: string[] }> {
    const changes = toProgressChanges(dto);
    const project = await this.projectAccessLookup.assertActiveForUpdate(projectId, manager);
    if (changes.recordedAt) validateRecordedAt(changes.recordedAt, project.startDate);

    const existing = await this.progressEntryLookup.findActiveInProject(projectId, progressId, manager, true);
    if (!existing) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);

    if (Object.keys(changes).length) {
      await manager.update(ProgressEntry, { id: progressId, isActive: true }, changes);
    }
    const removedFileNames = await this.replacePhotos(manager, progressId, photoChanges);
    const response = await this.progressEntryLookup.getResponse(projectId, progressId, manager);
    return { response, removedFileNames };
  }

  private async replacePhotos(
    manager: EntityManager,
    progressId: string,
    { removedIds, added, addedFileNames }: PhotoChanges,
  ): Promise<string[]> {
    const removed = removedIds.length
      ? await manager.find(ProgressPhoto, { where: { id: In(removedIds), progressEntry: { id: progressId } } })
      : [];
    if (removed.length !== removedIds.length) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);

    const kept = await manager.count(ProgressPhoto, { where: { progressEntry: { id: progressId } } });
    assertPhotoLimit(kept - removed.length + added.length);

    if (removed.length) await manager.delete(ProgressPhoto, removedIds);
    if (added.length) await manager.save(ProgressPhoto, toProgressPhotoRows(progressId, added, addedFileNames));
    return removed.map((photo) => photo.fileName);
  }
}
