import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { MESSAGES } from '../../common/constants/messages.constants';
import { ProjectAccessLookup } from '../../projects/lookups/project-access.lookup';
import { MAX_ITEMS } from '../constants/budget-import.constants';
import { CreateBudgetDto } from '../dto/create-budget.dto';
import { BudgetCategory } from '../entities/budget-category.entity';
import { toCategoryEntities } from '../utils/budget.utils';

// Confirma la vista previa: un solo presupuesto por obra, guardado completo o nada.
@Injectable()
export class CreateBudgetUseCase {
  constructor(
    private readonly dataSource: DataSource,
    private readonly projectAccessLookup: ProjectAccessLookup,
  ) {}

  async execute(projectId: string, dto: CreateBudgetDto): Promise<void> {
    const itemCount = dto.categories.reduce((sum, category) => sum + category.items.length, 0);
    if (itemCount > MAX_ITEMS) {
      throw new BadRequestException(MESSAGES.RULES.TOO_MANY_BUDGET_ITEMS(MAX_ITEMS));
    }

    await this.dataSource.transaction(async (manager) => {
      await this.projectAccessLookup.assertActiveForUpdate(projectId, manager);
      if (await manager.exists(BudgetCategory, { where: { project: { id: projectId } } })) {
        throw new ConflictException(MESSAGES.RULES.BUDGET_ALREADY_EXISTS);
      }
      const categories = toCategoryEntities(dto.categories).map((category) =>
        manager.create(BudgetCategory, { ...category, project: { id: projectId } }),
      );
      await manager.save(categories);
    });
  }
}
