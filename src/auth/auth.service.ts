import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';

import { MESSAGES } from '../common/constants/messages.constants';
import { CreateUserDto, LoginUserDto } from './dto';
import { User } from './entities/user.entity';
import type { JwtPayload } from './interfaces/jwt-payload.interface';
import type { NewAccount } from './interfaces/new-account.interface';
import { ValidRoles } from './interfaces/valid-roles';

const PASSWORD_SALT_ROUNDS = 10;
const UNIQUE_VIOLATION = '23505';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly jwtService: JwtService,
  ) {}

  async create(createUserDto: CreateUserDto) {
    const { role = ValidRoles.architect, ...account } = createUserDto;
    const user = await this.createAccount({ ...account, role });

    return {
      ...user,
      token: this.getJwtToken({ id: user.id }),
    };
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

  async login(loginUserDto: LoginUserDto) {
    const { email, password } = loginUserDto;

    const user = await this.userRepository.findOne({
      where: { email },
      select: { id: true, email: true, password: true, fullName: true, roles: true },
    });

    if (!user || !bcrypt.compareSync(password, user.password))
      throw new UnauthorizedException(MESSAGES.RULES.INVALID_CREDENTIALS);

    const { password: _, ...safeUser } = user;

    return {
      user: safeUser,
      token: this.getJwtToken({ id: user.id }),
    };
  }

  private getJwtToken(payload: JwtPayload) {
    return this.jwtService.sign(payload);
  }
}

function rejectDuplicateEmail(error: unknown): never {
  if (typeof error === 'object' && error !== null && 'code' in error && error.code === UNIQUE_VIOLATION) {
    throw new BadRequestException(MESSAGES.COMMON.ALREADY_EXISTS);
  }
  throw error;
}
