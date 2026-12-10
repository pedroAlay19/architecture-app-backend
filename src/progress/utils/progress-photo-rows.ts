import { BadRequestException } from '@nestjs/common';
import type { DeepPartial } from 'typeorm';

import { MESSAGES } from '../../common/constants/messages.constants';
import { MAX_PHOTOS_PER_ENTRY } from '../constants/progress-photos.constants';
import type { ProgressPhoto } from '../entities/progress-photo.entity';

export function toProgressPhotoRows(
  progressId: string,
  files: Express.Multer.File[],
  fileNames: string[],
): DeepPartial<ProgressPhoto>[] {
  return files.map((file, index) => ({
    progressEntry: { id: progressId },
    fileName: fileNames[index],
    mimeType: file.mimetype,
    size: file.size,
  }));
}

export function assertPhotoLimit(photoCount: number): void {
  if (photoCount > MAX_PHOTOS_PER_ENTRY) {
    throw new BadRequestException(MESSAGES.RULES.TOO_MANY_PROGRESS_PHOTOS(MAX_PHOTOS_PER_ENTRY));
  }
}
