import { ConflictException } from '@nestjs/common';

import type { BudgetImportService } from '../budget-import.service';
import type { BudgetService } from '../budget.service';
import { PreviewBudgetImportUseCase } from './preview-budget-import.use-case';

function setup(hasBudget: boolean) {
  const budgetService = { hasBudget: jest.fn().mockResolvedValue(hasBudget) };
  const budgetImportService = { preview: jest.fn() };
  const useCase = new PreviewBudgetImportUseCase(
    budgetService as unknown as BudgetService,
    budgetImportService as unknown as BudgetImportService,
  );
  return { useCase, budgetService, budgetImportService };
}

describe('PreviewBudgetImportUseCase', () => {
  it('parses the uploaded workbook if the project has no budget', async () => {
    const { useCase, budgetService, budgetImportService } = setup(false);
    const file = Buffer.from('workbook');
    const preview = { categories: [], warnings: [], summary: { categories: 0, items: 0, total: 0 } };
    budgetImportService.preview.mockResolvedValue(preview);

    await expect(useCase.execute('project-id', file)).resolves.toBe(preview);
    expect(budgetService.hasBudget).toHaveBeenCalledWith('project-id');
    expect(budgetImportService.preview).toHaveBeenCalledWith(file);
  });

  it('rejects an existing budget before parsing the workbook', async () => {
    const { useCase, budgetImportService } = setup(true);

    await expect(useCase.execute('project-id', Buffer.from('workbook'))).rejects.toBeInstanceOf(ConflictException);
    expect(budgetImportService.preview).not.toHaveBeenCalled();
  });
});
