import type { User } from '../../auth/entities/user.entity';
import type { ResidentContactResponse } from '../interfaces/resident-contact-response.interface';

export function toResidentContactResponse(user: User): ResidentContactResponse {
  return { id: user.id, fullName: user.fullName, email: user.email };
}
