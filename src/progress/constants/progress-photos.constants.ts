import { join } from 'node:path';

export const MAX_PHOTOS_PER_ENTRY = 3;
export const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024;
export const PHOTO_MIME_TYPES = /^image\/(jpeg|png|webp)$/;

export const PHOTO_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

// En producción PHOTOS_DIR debe apuntar a un volumen persistente.
export const PHOTOS_DIR = process.env.PHOTOS_DIR ?? join(process.cwd(), 'uploads', 'progress-photos');
