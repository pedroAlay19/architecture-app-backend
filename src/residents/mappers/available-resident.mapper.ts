import type { User } from '../../auth/entities/user.entity';
import type { AvailableResidentResponse } from '../interfaces/available-resident-response.interface';

export function toAvailableResidentResponse(user: User): AvailableResidentResponse {
  return { id: user.id, fullName: user.fullName, email: user.email };
}
