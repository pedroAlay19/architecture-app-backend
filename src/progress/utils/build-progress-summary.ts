import { round2 } from '../../common/utils/money';
import type { BudgetTree, BudgetTreeCategory, BudgetTreeItem } from '../../budget/interfaces/budget-tree.interface';
import type { Project } from '../../projects/entities/project.entity';
import type {
  ProgressSummary,
  ProgressSummaryCategory,
  ProgressSummaryItem,
} from '../interfaces/progress-summary.interface';
import { averageCappedPercent, itemProgressPercent } from '../../common/utils/progress-percent';

export function buildProgressSummary(
  project: Project,
  budget: BudgetTree,
  executedByItem: Map<string, number>,
): ProgressSummary {
  const categories = budget.categories.map((category) => toCategorySummary(category, executedByItem));

  return {
    project: { name: project.name, location: project.location, startDate: project.startDate },
    categories,
  };
}

function toCategorySummary(category: BudgetTreeCategory, executedByItem: Map<string, number>): ProgressSummaryCategory {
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
