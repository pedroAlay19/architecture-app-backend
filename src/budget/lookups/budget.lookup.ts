import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { EntityManager } from 'typeorm';

import { BudgetCategory } from '../entities/budget-category.entity';
import { BudgetItem } from '../entities/budget-item.entity';
import { toBudgetTree } from '../mappers/budget-tree.mapper';
import type { BudgetTree } from '../interfaces/budget-tree.interface';

import type { PlannedItem } from '../interfaces/planned-item.interface';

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

  // Rubros de todas las obras activas del arquitecto en una sola consulta.
  async findPlannedItemsByArchitect(architectId: string): Promise<PlannedItem[]> {
    const rows = await this.budgetItemRepository.createQueryBuilder('item')
      .innerJoin('item.category', 'category')
      .innerJoin('category.project', 'project')
      .innerJoin('project.contractor', 'contractor')
      .select('project.id', 'projectId')
      .addSelect('item.id', 'budgetItemId')
      .addSelect('item.quantity', 'plannedQuantity')
      .where('contractor.id = :architectId', { architectId })
      .andWhere('project.isActive = true')
      .getRawMany<{ projectId: string; budgetItemId: string; plannedQuantity: string }>();
    return rows.map((row) => ({ ...row, plannedQuantity: Number(row.plannedQuantity) }));
  }
}
