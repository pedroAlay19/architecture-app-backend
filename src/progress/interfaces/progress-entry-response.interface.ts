import type { ProgressPhotoResponse } from './progress-photo-response.interface';

export interface ProgressBudgetItemResponse {
  id: string;
  code: string | null;
  description: string;
  unit: string;
}

export interface ProgressEntryResponse {
  id: string;
  budgetItem: ProgressBudgetItemResponse;
  recordedBy: { id: string; fullName: string };
  quantity: number;
  recordedAt: string;
  notes: string | null;
  latitude: number;
  longitude: number;
  photos: ProgressPhotoResponse[];
}
