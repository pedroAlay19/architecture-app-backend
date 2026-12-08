export interface FinancialCategory {
  id: string;
  name: string;
  budgetedAmount: number;
  executedAmount: number;
  executedPercent: number;
}

export interface OverBudgetItem {
  budgetItemId: string;
  code: string | null;
  description: string;
  unit: string;
  plannedQuantity: number;
  executedQuantity: number;
  progressPercent: number;
  extraAmount: number;
}

export interface ExecutionPoint {
  date: string;
  executedAmount: number;
  cumulativeAmount: number;
}

// Solo para el arquitecto: incluye montos.
export interface FinancialSummary {
  budgetedAmount: number;
  executedAmount: number;
  executedPercent: number;
  categories: FinancialCategory[];
  overBudgetItems: OverBudgetItem[];
  timeline: ExecutionPoint[];
}
