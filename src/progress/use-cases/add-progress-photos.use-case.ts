import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';

import { MESSAGES } from '../../common/constants/messages.constants';
import { MAX_PHOTOS_PER_ENTRY } from '../constants/progress-photos.constants';
import { ProgressPhoto } from '../entities/progress-photo.entity';
import type { ProgressPhotoResponse } from '../interfaces/progress-photo-response.interface';
import { ProgressEntryLookup } from '../lookups/progress-entry.lookup';
import { toProgressPhotoResponse } from '../mappers/progress-photo.mapper';
import { PhotoStorageService } from '../services/photo-storage.service';

@Injectable()
export class AddProgressPhotosUseCase {
  constructor(
    private readonly dataSource: DataSource,
    private readonly progressEntryLookup: ProgressEntryLookup,
    private readonly photoStorage: PhotoStorageService,
  ) {}

  // Los archivos se escriben antes de la transacción; si algo falla después, se borran.
  async execute(projectId: string, progressId: string, files: Express.Multer.File[]): Promise<ProgressPhotoResponse[]> {
    const fileNames = await Promise.all(files.map((file) => this.photoStorage.write(file)));
    try {
      const saved = await this.dataSource.transaction((manager) =>
        this.savePhotos(manager, projectId, progressId, files, fileNames),
      );
      return saved.map((photo) => toProgressPhotoResponse(projectId, progressId, photo));
    } catch (error) {
      await this.photoStorage.remove(fileNames);
      throw error;
    }
  }

  private async savePhotos(
    manager: EntityManager,
    projectId: string,
    progressId: string,
    files: Express.Multer.File[],
    fileNames: string[],
  ): Promise<ProgressPhoto[]> {
    const entry = await this.progressEntryLookup.findActiveInProject(projectId, progressId, manager, true);
    if (!entry) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);

    const existing = await manager.count(ProgressPhoto, { where: { progressEntry: { id: progressId } } });
    if (existing + files.length > MAX_PHOTOS_PER_ENTRY) {
      throw new BadRequestException(MESSAGES.RULES.TOO_MANY_PROGRESS_PHOTOS(MAX_PHOTOS_PER_ENTRY));
    }
    return manager.save(
      files.map((file, index) =>
        manager.create(ProgressPhoto, {
          progressEntry: { id: progressId },
          fileName: fileNames[index],
          mimeType: file.mimetype,
          size: file.size,
        }),
      ),
    );
  }
}
