export interface ProgressSummaryItem {
  budgetItemId: string;
  code: string | null;
  description: string;
  unit: string;
  plannedQuantity: number;
  executedQuantity: number;
  remainingQuantity: number;
  progressPercent: number;
}

export interface ProgressSummary {
  items: ProgressSummaryItem[];
}
