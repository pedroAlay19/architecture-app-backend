import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import type { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { buildPagination } from '../../common/utils/paginate.util';
import { FindProgressQueryDto } from '../dto/find-progress-query.dto';
import { ProgressEntry } from '../entities/progress-entry.entity';
import type { ProgressEntryResponse } from '../interfaces/progress-entry-response.interface';
import { PROGRESS_ENTRY_RELATIONS } from '../lookups/progress-entry.lookup';
import { toProgressEntryResponse } from '../mappers/progress-entry.mapper';
import { buildProgressFilters } from '../utils/build-progress-filters';

@Injectable()
export class ListProgressEntriesUseCase {
  constructor(
    @InjectRepository(ProgressEntry)
    private readonly progressRepository: Repository<ProgressEntry>,
  ) {}

  async execute(
    projectId: string,
    query: FindProgressQueryDto,
  ): Promise<ProgressEntryResponse[] | PaginatedResult<ProgressEntryResponse>> {
    const where = buildProgressFilters(projectId, query);
    const relations = PROGRESS_ENTRY_RELATIONS;
    const order = { recordedAt: 'DESC' as const };

    if (!query.pagination) {
      const entries = await this.progressRepository.find({ where, relations, order });
      return entries.map((entry) => toProgressEntryResponse(projectId, entry));
    }

    const { page, limit, skip } = query.pagination;
    const [entries, total] = await this.progressRepository.findAndCount({
      where, relations, order, skip, take: limit,
    });
    return {
      data: entries.map((entry) => toProgressEntryResponse(projectId, entry)),
      metadata: buildPagination(total, page, limit),
    };
  }
}
