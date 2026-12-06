import { BadRequestException } from '@nestjs/common';
import { Between, ILike, LessThanOrEqual, MoreThan, MoreThanOrEqual } from 'typeorm';
import type { FindOptionsWhere } from 'typeorm';

import { MESSAGES } from '../../common/constants/messages.constants';
import type { FindProjectsQueryDto } from '../dto/find-projects-query.dto';
import type { Project } from '../entities/project.entity';

function startDateRange(from?: string, to?: string) {
  if (from && to) {
    if (from > to) throw new BadRequestException(MESSAGES.PROJECTS.INVALID_START_DATE_RANGE);
    return Between(from, to);
  }
  if (from) return MoreThanOrEqual(from);
  if (to) return LessThanOrEqual(to);
}

function buildSyncFilters(contractorId: string, since: string, query: FindProjectsQueryDto) {
  const { active, status, search, from, to, page, limit } = query;
  if ((active && active !== 'all') || (status && status !== 'all') ||
      search || from || to || page !== undefined || limit !== undefined) {
    throw new BadRequestException(MESSAGES.PROJECTS.INVALID_SYNC_FILTERS);
  }
  return { contractor: { id: contractorId }, updatedAt: MoreThan(new Date(since)) };
}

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
  return [{ ...filters, name: contains }, { ...filters, location: contains }, { ...filters, client: contains }];
}
