import { BadRequestException, Injectable, NotFoundException, OnModuleInit, StreamableFile } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DataSource, Repository } from 'typeorm';
import type { EntityManager } from 'typeorm';

import { MESSAGES } from '../../common/constants/messages.constants';
import { MAX_PHOTOS_PER_ENTRY, PHOTO_EXTENSIONS, PHOTOS_DIR } from '../constants/progress-photos.constants';
import { ProgressEntry } from '../entities/progress-entry.entity';
import { ProgressPhoto } from '../entities/progress-photo.entity';
import type { ProgressPhotoResponse } from '../interfaces/progress-photo-response.interface';
import { toProgressPhotoResponse } from '../mappers/progress-photo.mapper';

@Injectable()
export class ProgressPhotosService implements OnModuleInit {
  constructor(
    @InjectRepository(ProgressPhoto)
    private readonly photoRepository: Repository<ProgressPhoto>,
    private readonly dataSource: DataSource,
  ) {}

  async onModuleInit() {
    await mkdir(PHOTOS_DIR, { recursive: true });
  }

  // Los archivos se escriben antes de la transacción; si algo falla después, se borran.
  async add(projectId: string, progressId: string, files: Express.Multer.File[]): Promise<ProgressPhotoResponse[]> {
    const fileNames = await Promise.all(files.map((file) => this.writePhoto(file)));
    try {
      const saved = await this.dataSource.transaction(async (manager) => {
        await this.lockActiveEntry(projectId, progressId, manager);
        const existing = await manager.count(ProgressPhoto, { where: { progressEntry: { id: progressId } } });
        if (existing + files.length > MAX_PHOTOS_PER_ENTRY) {
          throw new BadRequestException(MESSAGES.RULES.TOO_MANY_PROGRESS_PHOTOS(MAX_PHOTOS_PER_ENTRY));
        }
        return manager.save(files.map((file, index) => manager.create(ProgressPhoto, {
          progressEntry: { id: progressId },
          fileName: fileNames[index],
          mimeType: file.mimetype,
          size: file.size,
        })));
      });
      return saved.map((photo) => toProgressPhotoResponse(projectId, progressId, photo));
    } catch (error) {
      await Promise.all(fileNames.map((fileName) => this.deleteFile(fileName)));
      throw error;
    }
  }

  async getFile(projectId: string, progressId: string, photoId: string): Promise<StreamableFile> {
    const photo = await this.findInProject(projectId, progressId, photoId);
    return new StreamableFile(createReadStream(join(PHOTOS_DIR, photo.fileName)), {
      type: photo.mimeType,
      length: photo.size,
    });
  }

  async remove(projectId: string, progressId: string, photoId: string): Promise<void> {
    const photo = await this.findInProject(projectId, progressId, photoId);
    await this.photoRepository.delete(photo.id);
    await this.deleteFile(photo.fileName);
  }

  private async findInProject(projectId: string, progressId: string, photoId: string): Promise<ProgressPhoto> {
    const photo = await this.photoRepository.findOne({
      where: { id: photoId, progressEntry: { id: progressId, isActive: true, project: { id: projectId } } },
    });
    if (!photo) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);
    return photo;
  }

  private async lockActiveEntry(projectId: string, progressId: string, manager: EntityManager): Promise<void> {
    const entry = await manager.findOne(ProgressEntry, {
      where: { id: progressId, project: { id: projectId }, isActive: true },
      lock: { mode: 'pessimistic_write' },
    });
    if (!entry) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);
  }

  private async writePhoto(file: Express.Multer.File): Promise<string> {
    const fileName = `${randomUUID()}.${PHOTO_EXTENSIONS[file.mimetype] ?? 'jpg'}`;
    await writeFile(join(PHOTOS_DIR, fileName), file.buffer);
    return fileName;
  }

  private deleteFile(fileName: string): Promise<void> {
    return rm(join(PHOTOS_DIR, fileName), { force: true });
  }
}
