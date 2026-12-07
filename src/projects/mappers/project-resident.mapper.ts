import type { User } from '../../auth/entities/user.entity';
import type { ProjectResidentResponse } from '../interfaces/project-resident-response.interface';

export function toProjectResidentResponse(resident: User): ProjectResidentResponse {
  return { id: resident.id, fullName: resident.fullName, email: resident.email };
}
