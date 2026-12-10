import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { MESSAGES } from '../../common/constants/messages.constants';
import { AuthService } from '../auth.service';
import { LoginUserDto } from '../dto';
import type { AuthResponse } from '../interfaces/auth-response.interface';
import { AuthSessionService } from '../services/auth-session.service';

@Injectable()
export class LoginUserUseCase {
  constructor(
    private readonly authService: AuthService,
    private readonly authSessionService: AuthSessionService,
  ) {}

  async execute({ email, password }: LoginUserDto): Promise<AuthResponse> {
    const user = await this.authService.findWithPasswordByEmail(email);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException(MESSAGES.RULES.INVALID_CREDENTIALS);
    }
    return this.authSessionService.open(user);
  }
}
