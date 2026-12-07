export interface ProgressBudgetItemResponse {
  id: string;
  code: string | null;
  description: string;
  unit: string;
}

export interface ProgressEntryResponse {
  id: string;
  projectId: string;
  budgetItem: ProgressBudgetItemResponse;
  recordedBy: { id: string; fullName: string };
  quantity: number;
  recordedAt: string;
  notes: string | null;
  latitude: number | null;
  longitude: number | null;
  isActive: boolean;
}
