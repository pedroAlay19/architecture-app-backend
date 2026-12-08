import { BadRequestException } from '@nestjs/common';

import { MESSAGES } from '../../common/constants/messages.constants';
import { RECORDED_AT_CLOCK_SKEW_MS } from '../constants/progress.constants';
import { toProjectDate } from './to-project-date';

export function validateRecordedAt(recordedAt: Date, projectStartDate: string, now = new Date()): void {
  if (recordedAt.getTime() > now.getTime() + RECORDED_AT_CLOCK_SKEW_MS) {
    throw new BadRequestException(MESSAGES.RULES.RECORDED_AT_IN_FUTURE);
  }
  if (toProjectDate(recordedAt) < projectStartDate.slice(0, 10)) {
    throw new BadRequestException(MESSAGES.RULES.RECORDED_AT_BEFORE_PROJECT_START);
  }
}
