import { itemTotal, round2 } from '../../budget/utils/money';
import type { BudgetTree, BudgetTreeCategory } from '../../budget/interfaces/budget-tree.interface';
import type { FinancialCategory, FinancialSummary } from '../interfaces/financial-summary.interface';

type QuantityByItem = Map<string, number>;

export function buildFinancialSummary(budget: BudgetTree, quantities: QuantityByItem): FinancialSummary {
  const categories = budget.categories.map((category) => toFinancialCategory(category, quantities));
  const executedAmount = round2(categories.reduce((total, category) => total + category.executedAmount, 0));

  return {
    budgetedAmount: budget.total,
    executedAmount,
    executedPercent: percentOf(executedAmount, budget.total),
    categories,
  };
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

function percentOf(part: number, whole: number): number {
  return whole > 0 ? round2((part / whole) * 100) : 0;
}
