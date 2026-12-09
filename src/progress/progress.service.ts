import { Injectable, NotFoundException, StreamableFile } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import type { User } from '../auth/entities/user.entity';
import { ValidRoles } from '../auth/interfaces/valid-roles';
import { BudgetLookup } from '../budget/lookups/budget.lookup';
import { round2 } from '../common/utils/money';
import { MESSAGES } from '../common/constants/messages.constants';
import type { PaginatedResult } from '../common/interfaces/paginated-result.interface';
import { buildPagination } from '../common/utils/paginate.util';
import type { Project } from '../projects/entities/project.entity';
import type { FindProgressQueryDto } from './dto/find-progress-query.dto';
import type { FindRecordableItemsQueryDto } from './dto/find-recordable-items-query.dto';
import { ProgressEntry } from './entities/progress-entry.entity';
import { ProgressPhoto } from './entities/progress-photo.entity';
import type { FinancialSummary } from './interfaces/financial-summary.interface';
import type { ProgressEntryResponse } from './interfaces/progress-entry-response.interface';
import type { ProgressFilterOptionsResponse } from './interfaces/progress-filter-options-response.interface';
import type { ProgressSummary } from './interfaces/progress-summary.interface';
import type { RecordableItemResponse } from './interfaces/recordable-item-response.interface';
import { PROGRESS_ENTRY_RELATIONS } from './lookups/progress-entry.lookup';
import { ProgressLookup } from './lookups/progress.lookup';
import { toProgressEntryResponse } from './mappers/progress-entry.mapper';
import { PhotoStorageService } from './services/photo-storage.service';
import { buildFinancialSummary } from './utils/build-financial-summary';
import { buildProgressFilters } from './utils/build-progress-filters';
import { buildProgressSummary } from './utils/build-progress-summary';

interface AuthorRow {
  id: string;
  fullName: string;
}

const ENTRY_LIST_ORDER = { recordedAt: 'DESC' } as const;

@Injectable()
export class ProgressService {
  constructor(
    @InjectRepository(ProgressEntry)
    private readonly progressRepository: Repository<ProgressEntry>,
    @InjectRepository(ProgressPhoto)
    private readonly photoRepository: Repository<ProgressPhoto>,
    private readonly progressLookup: ProgressLookup,
    private readonly budgetLookup: BudgetLookup,
    private readonly photoStorage: PhotoStorageService,
  ) {}

  async findAll(
    projectId: string,
    query: FindProgressQueryDto,
  ): Promise<ProgressEntryResponse[] | PaginatedResult<ProgressEntryResponse>> {
    const options = {
      where: buildProgressFilters(projectId, query),
      relations: PROGRESS_ENTRY_RELATIONS,
      order: ENTRY_LIST_ORDER,
    };
    const toResponse = (entry: ProgressEntry) => toProgressEntryResponse(projectId, entry);

    if (!query.pagination) return (await this.progressRepository.find(options)).map(toResponse);

    const { page, limit, skip } = query.pagination;
    const [entries, total] = await this.progressRepository.findAndCount({ ...options, skip, take: limit });
    return { data: entries.map(toResponse), metadata: buildPagination(total, page, limit) };
  }

  async findOne(projectId: string, progressId: string): Promise<ProgressEntryResponse> {
    const entry = await this.progressRepository.findOne({
      where: { id: progressId, project: { id: projectId }, isActive: true },
      relations: PROGRESS_ENTRY_RELATIONS,
    });
    if (!entry) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);
    return toProgressEntryResponse(projectId, entry);
  }

  async getSummary(project: Project): Promise<ProgressSummary> {
    const [budget, executed] = await Promise.all([
      this.budgetLookup.getTree(project.id),
      this.progressLookup.sumExecutedByItem(project.id),
    ]);
    return buildProgressSummary(project, budget, executed);
  }

  async getFinancialSummary(projectId: string): Promise<FinancialSummary> {
    const [budget, executed] = await Promise.all([
      this.budgetLookup.getTree(projectId),
      this.progressLookup.sumExecutedByItem(projectId),
    ]);
    return buildFinancialSummary(budget, executed);
  }

  async findRecordableItems(projectId: string, query: FindRecordableItemsQueryDto): Promise<RecordableItemResponse[]> {
    const [budget, executed] = await Promise.all([
      this.budgetLookup.getTree(projectId),
      this.progressLookup.sumExecutedByItem(projectId, query.excludeProgressId),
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

  // authors solo llega al arquitecto: el residente no filtra por quién registró.
  async findFilterOptions(projectId: string, user: User): Promise<ProgressFilterOptionsResponse> {
    const categories = await this.budgetLookup.findCategoryNames(projectId);
    const options: ProgressFilterOptionsResponse = {
      categories: categories.map(({ id, name }) => ({ id, name })),
      budgetItems: categories.flatMap((category) =>
        category.items.map(({ id, description }) => ({ id, categoryId: category.id, description })),
      ),
    };
    if (!user.roles.includes(ValidRoles.architect)) return options;

    return { ...options, authors: await this.findAuthors(projectId) };
  }

  async findPhoto(projectId: string, progressId: string, photoId: string): Promise<ProgressPhoto> {
    const photo = await this.photoRepository.findOne({
      where: { id: photoId, progressEntry: { id: progressId, isActive: true, project: { id: projectId } } },
    });
    if (!photo) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);
    return photo;
  }

  async getPhotoFile(projectId: string, progressId: string, photoId: string): Promise<StreamableFile> {
    const photo = await this.findPhoto(projectId, progressId, photoId);
    return this.photoStorage.stream(photo.fileName, photo.mimeType, photo.size);
  }

  private findAuthors(projectId: string): Promise<AuthorRow[]> {
    return this.progressRepository
      .createQueryBuilder('entry')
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
