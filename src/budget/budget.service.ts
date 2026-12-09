import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { MESSAGES } from '../common/constants/messages.constants';
import { BudgetCategory } from './entities/budget-category.entity';
import { BudgetItem } from './entities/budget-item.entity';
import type { BudgetItemResponse } from './interfaces/budget-item-response.interface';

// ON DELETE RESTRICT reports 23001; NO ACTION reports 23503.
const REFERENCED_ROW_ERRORS = new Set(['23001', '23503']);

@Injectable()
export class BudgetService {
  constructor(
    @InjectRepository(BudgetCategory)
    private readonly budgetCategoryRepository: Repository<BudgetCategory>,
    @InjectRepository(BudgetItem)
    private readonly budgetItemRepository: Repository<BudgetItem>,
  ) {}

  hasBudget(projectId: string): Promise<boolean> {
    return this.budgetCategoryRepository.exists({ where: { project: { id: projectId } } });
  }

  async findItem(projectId: string, budgetItemId: string): Promise<BudgetItemResponse> {
    const item = await this.budgetItemRepository.findOne({
      where: { id: budgetItemId, category: { project: { id: projectId } } },
      select: { id: true, code: true, description: true, unit: true },
    });
    if (!item) throw new NotFoundException(MESSAGES.RULES.BUDGET_ITEM_NOT_FOUND);
    return { id: item.id, code: item.code, description: item.description, unit: item.unit };
  }

  async deleteByProject(projectId: string): Promise<void> {
    const categories = await this.budgetCategoryRepository.find({
      where: { project: { id: projectId } },
      select: { id: true },
    });
    if (!categories.length) return;

    try {
      await this.budgetCategoryRepository.delete(categories.map((category) => category.id));
    } catch (error) {
      // Un rubro con avances no se borra: progress_entries.budgetItemId lo protege.
      if (REFERENCED_ROW_ERRORS.has((error as { code?: string }).code ?? '')) {
        throw new ConflictException(MESSAGES.RULES.BUDGET_HAS_PROGRESS);
      }
      throw error;
    }
  }
}
