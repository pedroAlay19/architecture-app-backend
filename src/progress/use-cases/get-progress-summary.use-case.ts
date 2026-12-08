import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { BudgetLookup } from '../../budget/lookups/budget.lookup';
import type { Project } from '../../projects/entities/project.entity';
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

  async execute(project: Project): Promise<ProgressSummary> {
    const [budget, entries] = await Promise.all([
      this.budgetLookup.getTree(project.id),
      this.progressRepository.find({
        where: { project: { id: project.id }, isActive: true },
        relations: { budgetItem: true },
      }),
    ]);

    return buildProgressSummary(
      project,
      budget,
      entries.map((entry) => ({ budgetItemId: entry.budgetItem.id, quantity: entry.quantity })),
    );
  }
}
