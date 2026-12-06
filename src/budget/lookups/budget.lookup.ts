import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { BudgetCategory } from '../entities/budget-category.entity';
import { toBudgetTree } from '../mappers/budget-tree.mapper';
import type { BudgetTree } from '../interfaces/budget-tree.interface';

@Injectable()
export class BudgetLookup {
  constructor(
    @InjectRepository(BudgetCategory)
    private readonly budgetCategoryRepository: Repository<BudgetCategory>,
  ) {}

  async getTree(projectId: string): Promise<BudgetTree> {
    const categories = await this.budgetCategoryRepository.find({
      where: { project: { id: projectId } },
      relations: { items: true },
      order: { order: 'ASC', items: { order: 'ASC' } },
    });

    return toBudgetTree(categories);
  }
}
