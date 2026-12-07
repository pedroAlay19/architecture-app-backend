import { BadRequestException } from '@nestjs/common';

import { MESSAGES } from '../../common/constants/messages.constants';

export function validateLocationCoordinates(
  latitude: number | undefined,
  longitude: number | undefined,
): void {
  if ((latitude === undefined) !== (longitude === undefined)) {
    throw new BadRequestException(MESSAGES.RULES.INVALID_LOCATION_COORDINATES);
  }
}
