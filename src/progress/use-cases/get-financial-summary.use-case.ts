import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { BudgetLookup } from '../../budget/lookups/budget.lookup';
import { ProgressEntry } from '../entities/progress-entry.entity';
import type { FinancialSummary } from '../interfaces/financial-summary.interface';
import { buildFinancialSummary } from '../utils/build-financial-summary';
import { toProjectDate } from '../utils/to-project-date';

@Injectable()
export class GetFinancialSummaryUseCase {
  constructor(
    @InjectRepository(ProgressEntry)
    private readonly progressRepository: Repository<ProgressEntry>,
    private readonly budgetLookup: BudgetLookup,
  ) {}

  async execute(projectId: string): Promise<FinancialSummary> {
    const [budget, entries] = await Promise.all([
      this.budgetLookup.getTree(projectId),
      this.progressRepository.find({
        where: { project: { id: projectId }, isActive: true },
        relations: { budgetItem: true },
      }),
    ]);

    return buildFinancialSummary(budget, entries.map((entry) => ({
      budgetItemId: entry.budgetItem.id,
      quantity: entry.quantity,
      date: toProjectDate(entry.recordedAt),
    })));
  }
}
