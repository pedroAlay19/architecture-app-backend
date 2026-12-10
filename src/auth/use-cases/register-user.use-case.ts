import { Injectable } from '@nestjs/common';

import { AuthService } from '../auth.service';
import { CreateUserDto } from '../dto';
import type { AuthResponse } from '../interfaces/auth-response.interface';
import { ValidRoles } from '../interfaces/valid-roles';
import { AuthSessionService } from '../services/auth-session.service';

// Misma respuesta que el login: el registro deja la sesión abierta.
@Injectable()
export class RegisterUserUseCase {
  constructor(
    private readonly authService: AuthService,
    private readonly authSessionService: AuthSessionService,
  ) {}

  async execute({ email, fullName, password, role = ValidRoles.architect }: CreateUserDto): Promise<AuthResponse> {
    const user = await this.authService.create({ email, fullName, password, role });
    return this.authSessionService.open(user);
  }
}
