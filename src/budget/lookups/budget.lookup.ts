import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { EntityManager } from 'typeorm';

import { BudgetCategory } from '../entities/budget-category.entity';
import { BudgetItem } from '../entities/budget-item.entity';
import { toBudgetTree } from '../mappers/budget-tree.mapper';
import type { BudgetTree } from '../interfaces/budget-tree.interface';

@Injectable()
export class BudgetLookup {
  constructor(
    @InjectRepository(BudgetCategory)
    private readonly budgetCategoryRepository: Repository<BudgetCategory>,
    @InjectRepository(BudgetItem)
    private readonly budgetItemRepository: Repository<BudgetItem>,
  ) {}

  async getTree(projectId: string): Promise<BudgetTree> {
    const categories = await this.budgetCategoryRepository.find({
      where: { project: { id: projectId } },
      relations: { items: true },
      order: { order: 'ASC', items: { order: 'ASC' } },
    });

    return toBudgetTree(categories);
  }

  // Solo nombres e ids, sin cantidades ni precios: sirve para listas de selección.
  findCategoryNames(projectId: string): Promise<BudgetCategory[]> {
    return this.budgetCategoryRepository.find({
      where: { project: { id: projectId } },
      relations: { items: true },
      select: { id: true, name: true, items: { id: true, description: true } },
      order: { order: 'ASC', items: { order: 'ASC' } },
    });
  }

  findItemForProject(
    projectId: string,
    budgetItemId: string,
    manager?: EntityManager,
  ): Promise<BudgetItem | null> {
    const repository = manager
      ? manager.getRepository(BudgetItem)
      : this.budgetItemRepository;
    return repository.findOne({
      where: { id: budgetItemId, category: { project: { id: projectId } } },
      relations: { category: true },
    });
  }
}
