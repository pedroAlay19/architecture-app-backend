import { Injectable, OnModuleInit, StreamableFile } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { PHOTO_EXTENSIONS, PHOTOS_DIR } from '../constants/progress-photos.constants';

// Solo el disco: qué foto pertenece a qué avance lo deciden el servicio y los casos de uso.
@Injectable()
export class PhotoStorageService implements OnModuleInit {
  async onModuleInit() {
    await mkdir(PHOTOS_DIR, { recursive: true });
  }

  async write(file: Express.Multer.File): Promise<string> {
    const fileName = `${randomUUID()}.${PHOTO_EXTENSIONS[file.mimetype] ?? 'jpg'}`;
    await writeFile(join(PHOTOS_DIR, fileName), file.buffer);
    return fileName;
  }

  stream(fileName: string, type: string, length: number): StreamableFile {
    return new StreamableFile(createReadStream(join(PHOTOS_DIR, fileName)), { type, length });
  }

  async remove(fileNames: string[]): Promise<void> {
    await Promise.all(fileNames.map((fileName) => rm(join(PHOTOS_DIR, fileName), { force: true })));
  }
}
