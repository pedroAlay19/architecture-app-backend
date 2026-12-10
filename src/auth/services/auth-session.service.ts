import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import type { User } from '../entities/user.entity';
import type { AuthResponse } from '../interfaces/auth-response.interface';
import type { JwtPayload } from '../interfaces/jwt-payload.interface';
import { toAuthResponse } from '../mappers/auth-user.mapper';

@Injectable()
export class AuthSessionService {
  constructor(private readonly jwtService: JwtService) {}

  open(user: User): AuthResponse {
    const payload: JwtPayload = { id: user.id };
    return toAuthResponse(user, this.jwtService.sign(payload));
  }
}
