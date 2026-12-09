import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ProgressPhoto } from '../entities/progress-photo.entity';
import { ProgressService } from '../progress.service';
import { PhotoStorageService } from '../services/photo-storage.service';

@Injectable()
export class RemoveProgressPhotoUseCase {
  constructor(
    @InjectRepository(ProgressPhoto)
    private readonly photoRepository: Repository<ProgressPhoto>,
    private readonly progressService: ProgressService,
    private readonly photoStorage: PhotoStorageService,
  ) {}

  // Primero la fila: si falla el borrado del archivo, queda un archivo huérfano y no una foto rota.
  async execute(projectId: string, progressId: string, photoId: string): Promise<void> {
    const photo = await this.progressService.findPhoto(projectId, progressId, photoId);
    await this.photoRepository.delete(photo.id);
    await this.photoStorage.remove([photo.fileName]);
  }
}
