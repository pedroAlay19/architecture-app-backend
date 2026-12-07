import { BadRequestException } from '@nestjs/common';
import { Between, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import type { FindOptionsWhere } from 'typeorm';

import { MESSAGES } from '../../common/constants/messages.constants';
import type { FindProgressQueryDto } from '../dto/find-progress-query.dto';
import type { ProgressEntry } from '../entities/progress-entry.entity';

export function buildProgressFilters(
  projectId: string,
  query: FindProgressQueryDto,
): FindOptionsWhere<ProgressEntry> {
  const where: FindOptionsWhere<ProgressEntry> = { project: { id: projectId }, isActive: true };
  if (query.budgetItemId) where.budgetItem = { id: query.budgetItemId };

  const recordedAt = recordedAtRange(query.from, query.to);
  if (recordedAt) where.recordedAt = recordedAt;
  return where;
}

function recordedAtRange(from?: string, to?: string) {
  if (from && to) {
    const start = new Date(from);
    const end = new Date(to);
    if (start > end) throw new BadRequestException(MESSAGES.RULES.INVALID_START_DATE_RANGE);
    return Between(start, end);
  }
  if (from) return MoreThanOrEqual(new Date(from));
  if (to) return LessThanOrEqual(new Date(to));
}
