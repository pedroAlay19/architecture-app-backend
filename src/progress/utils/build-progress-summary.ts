import { round2 } from '../../budget/utils/money';
import type { BudgetTree, BudgetTreeCategory, BudgetTreeItem } from '../../budget/interfaces/budget-tree.interface';
import type { Project } from '../../projects/entities/project.entity';
import type {
  ProgressSummary,
  ProgressSummaryCategory,
  ProgressSummaryItem,
} from '../interfaces/progress-summary.interface';

const FULL_PROGRESS_PERCENT = 100;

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
    progressPercent: item.quantity > 0 ? round2((executedQuantity / item.quantity) * 100) : 0,
  };
}

// Promedio simple por rubro: el residente no ve precios para ponderar.
// Un rubro excedido cuenta como 100 % para no inflar el avance del grupo.
function averageProgress(items: ProgressSummaryItem[]): number {
  if (items.length === 0) return 0;

  const sum = items.reduce(
    (total, item) => total + Math.min(item.progressPercent, FULL_PROGRESS_PERCENT),
    0,
  );
  return round2(sum / items.length);
}
