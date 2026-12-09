import { BadRequestException } from '@nestjs/common';
import { And, LessThan, MoreThanOrEqual } from 'typeorm';
import type { FindOptionsWhere } from 'typeorm';

import { MESSAGES } from '../../common/constants/messages.constants';
import type { FindProgressQueryDto } from '../dto/find-progress-query.dto';
import type { ProgressEntry } from '../entities/progress-entry.entity';
import { startOfNextProjectDay, startOfProjectDay } from './project-day-bounds';

export function buildProgressFilters(
  projectId: string,
  query: FindProgressQueryDto,
): FindOptionsWhere<ProgressEntry> {
  const where: FindOptionsWhere<ProgressEntry> = { project: { id: projectId }, isActive: true };
  const budgetItem = budgetItemFilter(query);
  if (budgetItem) where.budgetItem = budgetItem;
  if (query.recordedById) where.recordedBy = { id: query.recordedById };

  const recordedAt = recordedAtRange(query.from, query.to);
  if (recordedAt) where.recordedAt = recordedAt;
  return where;
}

function budgetItemFilter({ budgetItemId, categoryId }: FindProgressQueryDto) {
  if (!budgetItemId && !categoryId) return undefined;
  return {
    ...(budgetItemId && { id: budgetItemId }),
    ...(categoryId && { category: { id: categoryId } }),
  };
}

function recordedAtRange(from?: string, to?: string) {
  if (from && to && from > to) throw new BadRequestException(MESSAGES.RULES.INVALID_START_DATE_RANGE);
  const start = from ? MoreThanOrEqual(startOfProjectDay(from)) : undefined;
  const end = to ? LessThan(startOfNextProjectDay(to)) : undefined;
  if (start && end) return And(start, end);
  return start ?? end;
}
