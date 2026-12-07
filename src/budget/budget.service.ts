import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { BudgetCategory } from './entities/budget-category.entity';
import { DataSource, Repository } from 'typeorm';
import { CreateBudgetDto } from './dto/create-budget.dto';
import { MAX_ITEMS } from './constants/budget-import.constants';
import { MESSAGES } from '../common/constants/messages.constants';
import { ProjectAccessLookup } from '../projects/lookups/project-access.lookup';
import { toCategoryEntities } from './utils/budget.utils';

const FOREIGN_KEY_VIOLATION = '23503';

@Injectable()
export class BudgetService {

  constructor(
    @InjectRepository(BudgetCategory)
    private readonly budgetCategoryRepository: Repository<BudgetCategory>,

    private readonly dataSource: DataSource,
    private readonly projectAccessLookup: ProjectAccessLookup,
  ) {}

  async hasBudget(projectId: string): Promise<boolean> {
    return this.budgetCategoryRepository.exists({ where: { project: { id: projectId } } })
  }

  async createFromPreview(projectId: string, dto: CreateBudgetDto) {
    const itemCount = dto.categories.reduce((sum, c) => sum + c.items.length, 0);
    if (itemCount > MAX_ITEMS) {
      throw new BadRequestException(MESSAGES.RULES.TOO_MANY_BUDGET_ITEMS(MAX_ITEMS));
    }

    await this.dataSource.transaction(async (manager) => {
      await this.projectAccessLookup.assertActiveForUpdate(projectId, manager);

      const existing = await manager.count(BudgetCategory, {
        where: { project: { id: projectId } },
      });

      if (existing > 0) throw new ConflictException(MESSAGES.RULES.BUDGET_ALREADY_EXISTS);

      const categories = toCategoryEntities(dto.categories).map((category) => 
        manager.create(BudgetCategory, {...category, project: { id: projectId }})
      );

      await manager.save(categories)
    })
  }

  async deleteByProject(projectId: string) {
    const categories = await this.budgetCategoryRepository.find({
      where: { project: { id: projectId } },
      select: {id: true}
    });

    if (!categories.length) return;

    try {
      await this.budgetCategoryRepository.delete(categories.map((c) => c.id));
    } catch (error) {
      // progress_entries.budgetItemId usa ON DELETE RESTRICT: un rubro con avances no se borra.
      if ((error as { code?: string }).code === FOREIGN_KEY_VIOLATION) {
        throw new ConflictException(MESSAGES.RULES.BUDGET_HAS_PROGRESS);
      }
      throw error;
    }
  }

}
