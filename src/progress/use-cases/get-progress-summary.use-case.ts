import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { BudgetLookup } from '../../budget/lookups/budget.lookup';
import { ProgressEntry } from '../entities/progress-entry.entity';
import type { ProgressSummary } from '../interfaces/progress-summary.interface';
import { buildProgressSummary } from '../utils/build-progress-summary';

@Injectable()
export class GetProgressSummaryUseCase {
  constructor(
    @InjectRepository(ProgressEntry)
    private readonly progressRepository: Repository<ProgressEntry>,
    private readonly budgetLookup: BudgetLookup,
  ) {}

  async execute(projectId: string): Promise<ProgressSummary> {
    const [budget, entries] = await Promise.all([
      this.budgetLookup.getTree(projectId),
      this.progressRepository.find({
        where: { project: { id: projectId }, isActive: true },
        relations: { budgetItem: true },
      }),
    ]);

    return buildProgressSummary(
      budget,
      entries.map((entry) => ({ budgetItemId: entry.budgetItem.id, quantity: entry.quantity })),
    );
  }
}
