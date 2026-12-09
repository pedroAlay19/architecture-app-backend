export interface FinancialCategory {
  id: string;
  name: string;
  budgetedAmount: number;
  executedAmount: number;
  executedPercent: number;
}

// Solo para el arquitecto: incluye montos.
export interface FinancialSummary {
  budgetedAmount: number;
  executedAmount: number;
  executedPercent: number;
  categories: FinancialCategory[];
}
