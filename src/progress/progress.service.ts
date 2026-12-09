import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { MESSAGES } from '../common/constants/messages.constants';
import { ProgressEntry } from './entities/progress-entry.entity';
import type { ProgressEntryResponse } from './interfaces/progress-entry-response.interface';
import { PROGRESS_ENTRY_RELATIONS } from './lookups/progress-entry.lookup';
import { toProgressEntryResponse } from './mappers/progress-entry.mapper';

@Injectable()
export class ProgressService {
  constructor(
    @InjectRepository(ProgressEntry)
    private readonly progressRepository: Repository<ProgressEntry>,
  ) {}

  async findOne(projectId: string, progressId: string): Promise<ProgressEntryResponse> {
    const entry = await this.progressRepository.findOne({
      where: { id: progressId, project: { id: projectId }, isActive: true },
      relations: PROGRESS_ENTRY_RELATIONS,
    });
    if (!entry) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);
    return toProgressEntryResponse(entry);
  }
}
