import { round2 } from '../../budget/utils/money';
import type { BudgetTree, BudgetTreeCategory, BudgetTreeItem } from '../../budget/interfaces/budget-tree.interface';
import type { Project } from '../../projects/entities/project.entity';
import type {
  ProgressSummary,
  ProgressSummaryCategory,
  ProgressSummaryItem,
} from '../interfaces/progress-summary.interface';
import { averageCappedPercent, itemProgressPercent } from './progress-percent';

export interface ExecutedQuantity {
  budgetItemId: string;
  quantity: number;
}

export function buildProgressSummary(
  project: Project,
  budget: BudgetTree,
  executed: ExecutedQuantity[],
): ProgressSummary {
  const executedByItem = sumByItem(executed);
  const categories = budget.categories.map((category) => toCategorySummary(category, executedByItem));

  return {
    project: { id: project.id, name: project.name, location: project.location, status: project.status },
    progressPercent: averageProgress(categories.flatMap((category) => category.items)),
    categories,
  };
}

function sumByItem(executed: ExecutedQuantity[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const { budgetItemId, quantity } of executed) {
    totals.set(budgetItemId, (totals.get(budgetItemId) ?? 0) + quantity);
  }
  return totals;
}

function toCategorySummary(
  category: BudgetTreeCategory,
  executedByItem: Map<string, number>,
): ProgressSummaryCategory {
  const items = category.items.map((item) => toItemSummary(item, executedByItem.get(item.id) ?? 0));
  return { id: category.id, name: category.name, progressPercent: averageProgress(items), items };
}

// Un rubro puede superar el 100 %: remainingQuantity negativo avisa al cliente.
function toItemSummary(item: BudgetTreeItem, executed: number): ProgressSummaryItem {
  const executedQuantity = round2(executed);
  return {
    budgetItemId: item.id,
    code: item.code,
    description: item.description,
    unit: item.unit,
    plannedQuantity: item.quantity,
    executedQuantity,
    remainingQuantity: round2(item.quantity - executedQuantity),
    progressPercent: itemProgressPercent(item.quantity, executedQuantity),
  };
}

function averageProgress(items: ProgressSummaryItem[]): number {
  return averageCappedPercent(items.map((item) => item.progressPercent));
}
