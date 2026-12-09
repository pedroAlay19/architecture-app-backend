import type { ProgressEntry } from '../entities/progress-entry.entity';
import type { ProgressEntryResponse } from '../interfaces/progress-entry-response.interface';
import { toProgressPhotoResponse } from './progress-photo.mapper';

export function toProgressEntryResponse(projectId: string, entry: ProgressEntry): ProgressEntryResponse {
  const photos = [...(entry.photos ?? [])].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  return {
    id: entry.id,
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
    photos: photos.map((photo) => toProgressPhotoResponse(projectId, entry.id, photo)),
  };
}
