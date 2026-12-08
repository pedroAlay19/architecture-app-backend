import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import type { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { buildPagination } from '../../common/utils/paginate.util';
import { ProgressEntry } from '../../progress/entities/progress-entry.entity';
import type { ResidentActivityResponse } from '../interfaces/resident-response.interface';
import { toResidentActivityResponse } from '../mappers/resident-activity.mapper';

@Injectable()
export class ListResidentActivityUseCase {
  constructor(
    @InjectRepository(ProgressEntry)
    private readonly progressRepository: Repository<ProgressEntry>,
  ) {}

  // Solo avances en obras del arquitecto: un residente ajeno devuelve una lista vacía.
  async execute(
    architectId: string,
    residentId: string,
    { page, limit, skip }: PaginationQueryDto,
  ): Promise<PaginatedResult<ResidentActivityResponse>> {
    const [entries, total] = await this.progressRepository.findAndCount({
      where: {
        recordedBy: { id: residentId },
        project: { contractor: { id: architectId }, isActive: true },
        isActive: true,
      },
      relations: { project: true, budgetItem: true },
      order: { recordedAt: 'DESC' },
      skip,
      take: limit,
    });
    return { data: entries.map(toResidentActivityResponse), metadata: buildPagination(total, page, limit) };
  }
}
