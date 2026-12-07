import type { UpdateProgressEntryDto } from '../dto/update-progress-entry.dto';
import type { ProgressEntry } from '../entities/progress-entry.entity';

export type ProgressChanges = Partial<
  Pick<ProgressEntry, 'quantity' | 'recordedAt' | 'notes' | 'latitude' | 'longitude'>
>;

export function toProgressChanges(dto: UpdateProgressEntryDto): ProgressChanges {
  const changes: ProgressChanges = {};
  if (dto.quantity !== undefined) changes.quantity = dto.quantity;
  if (dto.recordedAt !== undefined) changes.recordedAt = new Date(dto.recordedAt);
  if (dto.notes !== undefined) changes.notes = dto.notes.trim() || null;
  if (dto.latitude !== undefined) changes.latitude = dto.latitude;
  if (dto.longitude !== undefined) changes.longitude = dto.longitude;
  return changes;
}
