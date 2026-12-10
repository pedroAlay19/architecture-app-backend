import type { User } from '../entities/user.entity';
import type { AuthResponse, AuthUserResponse } from '../interfaces/auth-response.interface';

// Nunca incluye el hash de la contraseña ni las relaciones del usuario.
export function toAuthUserResponse(user: User): AuthUserResponse {
  return { id: user.id, email: user.email, fullName: user.fullName, roles: user.roles };
}

export function toAuthResponse(user: User, token: string): AuthResponse {
  return { user: toAuthUserResponse(user), token };
}
