import { BadRequestException } from '@nestjs/common';

import { MESSAGES } from '../../common/constants/messages.constants';
import { PROJECT_TIME_ZONE, RECORDED_AT_CLOCK_SKEW_MS } from '../constants/progress.constants';

const calendarDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: PROJECT_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function validateRecordedAt(recordedAt: Date, projectStartDate: string, now = new Date()): void {
  if (recordedAt.getTime() > now.getTime() + RECORDED_AT_CLOCK_SKEW_MS) {
    throw new BadRequestException(MESSAGES.RULES.RECORDED_AT_IN_FUTURE);
  }
  if (calendarDate.format(recordedAt) < projectStartDate.slice(0, 10)) {
    throw new BadRequestException(MESSAGES.RULES.RECORDED_AT_BEFORE_PROJECT_START);
  }
}
