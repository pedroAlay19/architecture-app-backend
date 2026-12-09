import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';

import { MESSAGES } from '../common/constants/messages.constants';
import { isPgError, PG_ERROR } from '../common/utils/postgres-error.util';
import { CreateUserDto, LoginUserDto } from './dto';
import { User } from './entities/user.entity';
import type { AuthResponse } from './interfaces/auth-response.interface';
import type { JwtPayload } from './interfaces/jwt-payload.interface';
import { toAuthUserResponse } from './mappers/auth-user.mapper';
import type { NewAccount } from './interfaces/new-account.interface';
import { ValidRoles } from './interfaces/valid-roles';

const PASSWORD_SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly jwtService: JwtService,
  ) {}

  // Misma respuesta que el login: el registro deja la sesión abierta.
  async create({ email, fullName, password, role = ValidRoles.architect }: CreateUserDto): Promise<AuthResponse> {
    const user = await this.createAccount({ email, fullName, password, role });
    return this.toAuthResponse(user);
  }

  // Alta de una cuenta con contraseña cifrada; un correo repetido responde 400.
  async createAccount({ password, role, createdById, ...data }: NewAccount): Promise<User> {
    const user = this.userRepository.create({
      ...data,
      roles: [role],
      password: await bcrypt.hash(password, PASSWORD_SALT_ROUNDS),
      ...(createdById && { createdBy: { id: createdById } }),
    });
    return this.userRepository.save(user).catch(rejectDuplicateEmail);
  }

  // El correo se guarda en minúsculas, así que se compara igual.
  async login({ email, password }: LoginUserDto): Promise<AuthResponse> {
    const user = await this.userRepository.findOne({
      where: { email: email.toLowerCase().trim() },
      select: { id: true, email: true, password: true, fullName: true, roles: true },
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException(MESSAGES.RULES.INVALID_CREDENTIALS);
    }
    return this.toAuthResponse(user);
  }

  private toAuthResponse(user: User): AuthResponse {
    const payload: JwtPayload = { id: user.id };
    return { user: toAuthUserResponse(user), token: this.jwtService.sign(payload) };
  }
}

function rejectDuplicateEmail(error: unknown): never {
  if (isPgError(error, PG_ERROR.UNIQUE_VIOLATION)) {
    throw new BadRequestException(MESSAGES.COMMON.ALREADY_EXISTS);
  }
  throw error;
}
