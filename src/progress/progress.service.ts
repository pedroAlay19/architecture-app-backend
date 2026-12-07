import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, DataSource, LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';
import type { EntityManager, FindOptionsWhere, QueryDeepPartialEntity } from 'typeorm';

import { BudgetLookup } from '../budget/lookups/budget.lookup';
import { MESSAGES } from '../common/constants/messages.constants';
import type { PaginatedResult } from '../common/interfaces/paginated-result.interface';
import { round2 } from '../budget/utils/money';
import { ProjectAccessLookup } from '../projects/lookups/project-access.lookup';
import { FindProgressQueryDto } from './dto/find-progress-query.dto';
import { UpdateProgressEntryDto } from './dto/update-progress-entry.dto';
import { ProgressEntry } from './entities/progress-entry.entity';
import type { ProgressSummary } from './interfaces/progress-summary.interface';
import type { ProgressEntryResponse } from './interfaces/progress-entry-response.interface';
import { toProgressEntryResponse } from './mappers/progress-entry.mapper';
import { validateLocationCoordinates } from './utils/validate-location-coordinates';
import { validateRecordedAt } from './utils/validate-recorded-at';

@Injectable()
export class ProgressService {
  constructor(
    @InjectRepository(ProgressEntry)
    private readonly progressRepository: Repository<ProgressEntry>,
    private readonly dataSource: DataSource,
    private readonly projectAccessLookup: ProjectAccessLookup,
    private readonly budgetLookup: BudgetLookup,
  ) {}

  async findAll(
    projectId: string,
    query: FindProgressQueryDto,
  ): Promise<ProgressEntryResponse[] | PaginatedResult<ProgressEntryResponse>> {
    const where: FindOptionsWhere<ProgressEntry> = {
      project: { id: projectId },
      isActive: true,
    };
    if (query.budgetItemId) where.budgetItem = { id: query.budgetItemId };
    if (query.from && query.to) {
      const from = new Date(query.from);
      const to = new Date(query.to);
      if (from > to) {
        throw new BadRequestException(MESSAGES.RULES.INVALID_START_DATE_RANGE);
      }
      where.recordedAt = Between(from, to);
    } else if (query.from) {
      where.recordedAt = MoreThanOrEqual(new Date(query.from));
    } else if (query.to) {
      where.recordedAt = LessThanOrEqual(new Date(query.to));
    }

    const relations = { project: true, budgetItem: true, recordedBy: true };
    const order = { recordedAt: 'DESC' as const };

    if (!query.pagination) {
      const entries = await this.progressRepository.find({ where, relations, order });
      return entries.map(toProgressEntryResponse);
    }

    const { page, limit, skip } = query.pagination;
    const [entries, total] = await this.progressRepository.findAndCount({
      where,
      relations,
      order,
      skip,
      take: limit,
    });
    return {
      data: entries.map(toProgressEntryResponse),
      metadata: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async summary(projectId: string): Promise<ProgressSummary> {
    const [budget, entries] = await Promise.all([
      this.budgetLookup.getTree(projectId),
      this.progressRepository.find({
        where: { project: { id: projectId }, isActive: true },
        relations: { budgetItem: true },
      }),
    ]);

    const executedByItem = new Map<string, number>();
    for (const entry of entries) {
      const itemId = entry.budgetItem.id;
      executedByItem.set(itemId, (executedByItem.get(itemId) ?? 0) + entry.quantity);
    }

    const items = budget.categories.flatMap((category) =>
      category.items.map((item) => {
        const executedQuantity = round2(executedByItem.get(item.id) ?? 0);
        return {
          budgetItemId: item.id,
          code: item.code,
          description: item.description,
          unit: item.unit,
          plannedQuantity: item.quantity,
          executedQuantity,
          remainingQuantity: round2(item.quantity - executedQuantity),
          progressPercent: item.quantity > 0
            ? round2((executedQuantity / item.quantity) * 100)
            : 0,
        };
      }),
    );

    return { items };
  }

  async update(
    projectId: string,
    progressId: string,
    dto: UpdateProgressEntryDto,
  ): Promise<ProgressEntryResponse> {
    return this.dataSource.transaction(async (manager: EntityManager) => {
      const project = await this.projectAccessLookup.assertActiveForUpdate(projectId, manager);
      if (dto.recordedAt !== undefined) {
        validateRecordedAt(new Date(dto.recordedAt), project.startDate);
      }

      const existing = await manager.findOne(ProgressEntry, {
        where: { id: progressId, project: { id: projectId }, isActive: true },
      });
      if (!existing) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);

      const latitude = dto.latitude as number | undefined;
      const longitude = dto.longitude as number | undefined;
      validateLocationCoordinates(latitude, longitude);

      const changes: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(dto)) {
        if (value === undefined) continue;
        changes[key] = key === 'recordedAt'
          ? new Date(value as string)
          : key === 'notes'
            ? (value as string).trim() || null
            : value;
      }

      await manager.update(
        ProgressEntry,
        { id: progressId, isActive: true },
        changes as QueryDeepPartialEntity<ProgressEntry>,
      );
      const updated = await manager.findOne(ProgressEntry, {
        where: { id: progressId },
        relations: { project: true, budgetItem: true, recordedBy: true },
      });
      if (!updated) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);
      return toProgressEntryResponse(updated);
    });
  }

  async deactivate(projectId: string, progressId: string): Promise<void> {
    return this.dataSource.transaction(async (manager: EntityManager) => {
      await this.projectAccessLookup.assertActiveForUpdate(projectId, manager);
      const projectEntry = { id: progressId, project: { id: projectId } };
      const result = await manager.update(
        ProgressEntry,
        { ...projectEntry, isActive: true },
        { isActive: false },
      );
      if (result.affected) return;
      // Repetir la anulación responde bien; un avance que no existe en la obra es 404.
      if (!await manager.exists(ProgressEntry, { where: projectEntry })) {
        throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);
      }
    });
  }
}
