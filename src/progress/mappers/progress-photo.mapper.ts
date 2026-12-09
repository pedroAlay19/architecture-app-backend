import type { ProgressPhoto } from '../entities/progress-photo.entity';
import type { ProgressPhotoResponse } from '../interfaces/progress-photo-response.interface';

export function toProgressPhotoResponse(
  projectId: string,
  progressId: string,
  photo: ProgressPhoto,
): ProgressPhotoResponse {
  return { id: photo.id, url: `/api/projects/${projectId}/progress/${progressId}/photos/${photo.id}` };
}
