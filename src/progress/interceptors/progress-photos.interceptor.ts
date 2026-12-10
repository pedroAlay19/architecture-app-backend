import { FilesInterceptor } from '@nestjs/platform-express';

import { MAX_PHOTO_SIZE_BYTES, MAX_PHOTOS_PER_ENTRY } from '../constants/progress-photos.constants';

// Solo lee multipart: una petición JSON pasa sin archivos.
export const progressPhotosInterceptor = () =>
  FilesInterceptor('photos', MAX_PHOTOS_PER_ENTRY, { limits: { fileSize: MAX_PHOTO_SIZE_BYTES } });
