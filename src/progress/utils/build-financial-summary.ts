import { itemTotal, round2 } from '../../budget/utils/money';
import type { BudgetTree, BudgetTreeCategory, BudgetTreeItem } from '../../budget/interfaces/budget-tree.interface';
import type {
  ExecutionPoint,
  FinancialCategory,
  FinancialSummary,
  OverBudgetItem,
} from '../interfaces/financial-summary.interface';

export interface ExecutedEntry {
  budgetItemId: string;
  quantity: number;
  date: string;
}

type QuantityByItem = Map<string, number>;

export function buildFinancialSummary(budget: BudgetTree, entries: ExecutedEntry[]): FinancialSummary {
  const quantities = sumQuantities(entries);
  const categories = budget.categories.map((category) => toFinancialCategory(category, quantities));
  const executedAmount = round2(categories.reduce((total, category) => total + category.executedAmount, 0));
  const items = budget.categories.flatMap((category) => category.items);

  return {
    budgetedAmount: budget.total,
    executedAmount,
    executedPercent: percentOf(executedAmount, budget.total),
    categories,
    overBudgetItems: items.flatMap((item) => toOverBudgetItem(item, quantities.get(item.id) ?? 0)),
    timeline: buildTimeline(items, entries),
  };
}

function sumQuantities(entries: ExecutedEntry[]): QuantityByItem {
  const totals: QuantityByItem = new Map();
  for (const { budgetItemId, quantity } of entries) {
    totals.set(budgetItemId, (totals.get(budgetItemId) ?? 0) + quantity);
  }
  return totals;
}

function toFinancialCategory(category: BudgetTreeCategory, quantities: QuantityByItem): FinancialCategory {
  const executedAmount = round2(category.items.reduce(
    (total, item) => total + itemTotal(quantities.get(item.id) ?? 0, item.unitPrice),
    0,
  ));
  return {
    id: category.id,
    name: category.name,
    budgetedAmount: category.subtotal,
    executedAmount,
    executedPercent: percentOf(executedAmount, category.subtotal),
  };
}

// Un array vacío o de un elemento permite usar flatMap como filtro + mapeo.
function toOverBudgetItem(item: BudgetTreeItem, executed: number): OverBudgetItem[] {
  const executedQuantity = round2(executed);
  if (executedQuantity <= item.quantity) return [];

  return [{
    budgetItemId: item.id,
    code: item.code,
    description: item.description,
    unit: item.unit,
    plannedQuantity: item.quantity,
    executedQuantity,
    progressPercent: percentOf(executedQuantity, item.quantity),
    extraAmount: itemTotal(executedQuantity - item.quantity, item.unitPrice),
  }];
}

function buildTimeline(items: BudgetTreeItem[], entries: ExecutedEntry[]): ExecutionPoint[] {
  const prices = new Map(items.map((item) => [item.id, item.unitPrice]));
  const amountByDate = new Map<string, number>();
  for (const { budgetItemId, quantity, date } of entries) {
    const amount = itemTotal(quantity, prices.get(budgetItemId) ?? 0);
    amountByDate.set(date, (amountByDate.get(date) ?? 0) + amount);
  }
  return accumulate([...amountByDate].sort(([a], [b]) => a.localeCompare(b)));
}

function accumulate(dailyAmounts: [string, number][]): ExecutionPoint[] {
  let cumulative = 0;
  return dailyAmounts.map(([date, amount]) => {
    cumulative = round2(cumulative + amount);
    return { date, executedAmount: round2(amount), cumulativeAmount: cumulative };
  });
}

function percentOf(part: number, whole: number): number {
  return whole > 0 ? round2((part / whole) * 100) : 0;
}
