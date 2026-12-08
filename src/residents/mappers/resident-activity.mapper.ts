import type { ProgressEntry } from '../../progress/entities/progress-entry.entity';
import type { ResidentActivityResponse } from '../interfaces/resident-response.interface';

export function toResidentActivityResponse(entry: ProgressEntry): ResidentActivityResponse {
  return {
    id: entry.id,
    project: { id: entry.project.id, name: entry.project.name },
    budgetItem: {
      id: entry.budgetItem.id,
      description: entry.budgetItem.description,
      unit: entry.budgetItem.unit,
    },
    quantity: entry.quantity,
    recordedAt: new Date(entry.recordedAt).toISOString(),
    notes: entry.notes,
  };
}
