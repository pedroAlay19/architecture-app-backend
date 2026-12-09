import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import type { User } from '../auth/entities/user.entity';
import { ValidRoles } from '../auth/interfaces/valid-roles';
import { round2 } from '../budget/utils/money';
import { BudgetLookup } from '../budget/lookups/budget.lookup';
import { MESSAGES } from '../common/constants/messages.constants';
import type { FindRecordableItemsQueryDto } from './dto/find-recordable-items-query.dto';
import { ProgressEntry } from './entities/progress-entry.entity';
import type { ProgressEntryResponse } from './interfaces/progress-entry-response.interface';
import type { ProgressFilterOptionsResponse } from './interfaces/progress-filter-options-response.interface';
import type { RecordableItemResponse } from './interfaces/recordable-item-response.interface';
import { PROGRESS_ENTRY_RELATIONS } from './lookups/progress-entry.lookup';
import { toProgressEntryResponse } from './mappers/progress-entry.mapper';

interface AuthorRow {
  id: string;
  fullName: string;
}

@Injectable()
export class ProgressService {
  constructor(
    @InjectRepository(ProgressEntry)
    private readonly progressRepository: Repository<ProgressEntry>,
    private readonly budgetLookup: BudgetLookup,
  ) {}

  async findOne(projectId: string, progressId: string): Promise<ProgressEntryResponse> {
    const entry = await this.progressRepository.findOne({
      where: { id: progressId, project: { id: projectId }, isActive: true },
      relations: PROGRESS_ENTRY_RELATIONS,
    });
    if (!entry) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);
    return toProgressEntryResponse(projectId, entry);
  }

  async findRecordableItems(projectId: string, query: FindRecordableItemsQueryDto): Promise<RecordableItemResponse[]> {
    const [budget, executed] = await Promise.all([
      this.budgetLookup.getTree(projectId),
      this.sumExecutedByItem(projectId, query.excludeProgressId),
    ]);
    return budget.categories
      .flatMap((category) => category.items)
      .filter((item) => !query.budgetItemId || item.id === query.budgetItemId)
      .map((item) => ({
        id: item.id,
        code: item.code,
        description: item.description,
        unit: item.unit,
        remainingQuantity: round2(item.quantity - (executed.get(item.id) ?? 0)),
      }));
  }

  private async sumExecutedByItem(projectId: string, excludeProgressId?: string): Promise<Map<string, number>> {
    const builder = this.progressRepository.createQueryBuilder('entry')
      .innerJoin('entry.project', 'project')
      .innerJoin('entry.budgetItem', 'item')
      .select('item.id', 'budgetItemId')
      .addSelect('SUM(entry.quantity)', 'quantity')
      .where('project.id = :projectId', { projectId })
      .andWhere('entry.isActive = true')
      .groupBy('item.id');
    if (excludeProgressId) builder.andWhere('entry.id != :excludeProgressId', { excludeProgressId });

    const rows = await builder.getRawMany<{ budgetItemId: string; quantity: string }>();
    return new Map(rows.map((row) => [row.budgetItemId, Number(row.quantity)]));
  }

  // authors solo llega al arquitecto: el residente no filtra por quién registró.
  async findFilterOptions(projectId: string, user: User): Promise<ProgressFilterOptionsResponse> {
    const categories = await this.budgetLookup.findCategoryNames(projectId);
    const options: ProgressFilterOptionsResponse = {
      categories: categories.map(({ id, name }) => ({ id, name })),
      budgetItems: categories.flatMap((category) => category.items.map(({ id, description }) =>
        ({ id, categoryId: category.id, description }))),
    };
    if (!user.roles.includes(ValidRoles.architect)) return options;

    return { ...options, authors: await this.findAuthors(projectId) };
  }

  private findAuthors(projectId: string): Promise<AuthorRow[]> {
    return this.progressRepository.createQueryBuilder('entry')
      .innerJoin('entry.project', 'project')
      .innerJoin('entry.recordedBy', 'author')
      .select('author.id', 'id')
      .addSelect('author.fullName', 'fullName')
      .where('project.id = :projectId', { projectId })
      .andWhere('entry.isActive = true')
      .groupBy('author.id')
      .addGroupBy('author.fullName')
      .orderBy('author.fullName', 'ASC')
      .getRawMany<AuthorRow>();
  }
}
