import { BadRequestException, FileTypeValidator, MaxFileSizeValidator, ParseFilePipe } from '@nestjs/common';

import { MESSAGES } from '../../common/constants/messages.constants';
import { MAX_PHOTO_SIZE_BYTES, PHOTO_MIME_TYPES } from '../constants/progress-photos.constants';

// Las fotos son opcionales. FileTypeValidator revisa el contenido del archivo, no solo el tipo que declara el cliente.
export const progressPhotosPipe = () =>
  new ParseFilePipe({
    fileIsRequired: false,
    validators: [
      new FileTypeValidator({ fileType: PHOTO_MIME_TYPES }),
      new MaxFileSizeValidator({ maxSize: MAX_PHOTO_SIZE_BYTES }),
    ],
    exceptionFactory: () => new BadRequestException(MESSAGES.RULES.PROGRESS_PHOTO_REQUIRED),
  });
