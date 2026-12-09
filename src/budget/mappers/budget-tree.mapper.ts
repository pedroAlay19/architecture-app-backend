import { sumItems } from '../utils/budget.utils';
import { itemTotal, round2 } from '../../common/utils/money';
import type { BudgetCategory } from '../entities/budget-category.entity';
import type { BudgetTree, BudgetTreeCategory } from '../interfaces/budget-tree.interface';

export function toBudgetTree(categories: BudgetCategory[]): BudgetTree {
  const mapped: BudgetTreeCategory[] = categories.map((category) => ({
    id: category.id,
    name: category.name,
    subtotal: sumItems(category.items),
    items: category.items.map((item) => ({
      id: item.id,
      code: item.code,
      description: item.description,
      unit: item.unit,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: itemTotal(item.quantity, item.unitPrice),
    })),
  }));

  return {
    categories: mapped,
    total: round2(mapped.reduce((sum, category) => sum + category.subtotal, 0)),
  };
}
