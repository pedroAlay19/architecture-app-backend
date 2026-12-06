import { BadRequestException } from '@nestjs/common';
import { Between, ILike, LessThanOrEqual, MoreThan, MoreThanOrEqual } from 'typeorm';
import type { FindOptionsWhere } from 'typeorm';

import { MESSAGES } from '../../common/constants/messages.constants';
import type { FindProjectsQueryDto } from '../dto/find-projects-query.dto';
import type { Project } from '../entities/project.entity';

const PROJECT_SEARCH_FIELDS = ['name', 'location', 'client'] as const;

export function buildProjectFilters(
  contractorId: string,
  query: FindProjectsQueryDto,
): FindOptionsWhere<Project> | FindOptionsWhere<Project>[] {
  const { status, active = 'active', search, from, to, since } = query;
  if (since !== undefined) return buildSyncFilters(contractorId, since, query);

  const filters: FindOptionsWhere<Project> = { contractor: { id: contractorId } };
  if (active !== 'all') filters.isActive = active === 'active';
  if (status && status !== 'all') filters.status = status;

  const startDate = startDateRange(from, to);
  if (startDate) filters.startDate = startDate;
  if (!search) return filters;

  const contains = ILike('%' + search.replace(/[\\%_]/g, '\\$&') + '%');
  return PROJECT_SEARCH_FIELDS.map((field) => ({ ...filters, [field]: contains }));
}

function startDateRange(from?: string, to?: string) {
  if (from && to) {
    if (from > to) throw new BadRequestException(MESSAGES.RULES.INVALID_START_DATE_RANGE);
    return Between(from, to);
  }
  if (from) return MoreThanOrEqual(from);
  if (to) return LessThanOrEqual(to);
}

function buildSyncFilters(contractorId: string, since: string, query: FindProjectsQueryDto) {
  assertSyncFilters(query);
  return { contractor: { id: contractorId }, updatedAt: MoreThan(new Date(since)) };
}

export function assertSyncFilters(query: FindProjectsQueryDto): void {
  const { active, status, search, from, to, pagination } = query;
  if ((active && active !== 'all') || (status && status !== 'all') ||
      search || from || to || pagination) {
    throw new BadRequestException(MESSAGES.RULES.INVALID_SYNC_FILTERS);
  }
}
