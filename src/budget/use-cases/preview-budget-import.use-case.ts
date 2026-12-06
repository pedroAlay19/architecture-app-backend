import { ConflictException, Injectable } from '@nestjs/common';

import { MESSAGES } from '../../common/constants/messages.constants';
import { BudgetImportService } from '../budget-import.service';
import { BudgetService } from '../budget.service';
import type { BudgetPreview } from '../interfaces/budget-preview.interface';

@Injectable()
export class PreviewBudgetImportUseCase {
  constructor(
    private readonly budgetService: BudgetService,
    private readonly budgetImportService: BudgetImportService,
  ) {}

  async execute(projectId: string, buffer: Buffer): Promise<BudgetPreview> {
    if (await this.budgetService.hasBudget(projectId)) {
      throw new ConflictException(MESSAGES.RULES.BUDGET_ALREADY_EXISTS);
    }
    return this.budgetImportService.preview(buffer);
  }
}
