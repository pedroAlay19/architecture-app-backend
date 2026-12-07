import type { ProgressEntry } from '../entities/progress-entry.entity';
import type { ProgressEntryResponse } from '../interfaces/progress-entry-response.interface';

export function toProgressEntryResponse(entry: ProgressEntry): ProgressEntryResponse {
  return {
    id: entry.id,
    projectId: entry.project.id,
    budgetItem: {
      id: entry.budgetItem.id,
      code: entry.budgetItem.code,
      description: entry.budgetItem.description,
      unit: entry.budgetItem.unit,
    },
    recordedBy: {
      id: entry.recordedBy.id,
      fullName: entry.recordedBy.fullName,
    },
    quantity: entry.quantity,
    recordedAt: entry.recordedAt instanceof Date
      ? entry.recordedAt.toISOString()
      : String(entry.recordedAt),
    notes: entry.notes,
    latitude: entry.latitude,
    longitude: entry.longitude,
    isActive: entry.isActive,
  };
}
