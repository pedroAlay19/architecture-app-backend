import { round2 } from '../../budget/utils/money';
import type { BudgetTree } from '../../budget/interfaces/budget-tree.interface';
import type { ProgressSummary } from '../interfaces/progress-summary.interface';

export interface ExecutedQuantity {
  budgetItemId: string;
  quantity: number;
}

// Un rubro puede superar el 100 %: remainingQuantity negativo avisa al cliente.
export function buildProgressSummary(
  budget: BudgetTree,
  executed: ExecutedQuantity[],
): ProgressSummary {
  const executedByItem = new Map<string, number>();
  for (const { budgetItemId, quantity } of executed) {
    executedByItem.set(budgetItemId, (executedByItem.get(budgetItemId) ?? 0) + quantity);
  }

  const items = budget.categories.flatMap((category) =>
    category.items.map((item) => {
      const executedQuantity = round2(executedByItem.get(item.id) ?? 0);
      return {
        budgetItemId: item.id,
        code: item.code,
        description: item.description,
        unit: item.unit,
        plannedQuantity: item.quantity,
        executedQuantity,
        remainingQuantity: round2(item.quantity - executedQuantity),
        progressPercent: item.quantity > 0
          ? round2((executedQuantity / item.quantity) * 100)
          : 0,
      };
    }),
  );

  return { items };
}
