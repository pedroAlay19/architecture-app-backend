import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';

import { MESSAGES } from '../common/constants/messages.constants';
import { isPgError, PG_ERROR } from '../common/utils/postgres-error.util';
import { User } from './entities/user.entity';
import type { NewAccount } from './interfaces/new-account.interface';

const PASSWORD_SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // Alta de una cuenta con contraseña cifrada; un correo repetido responde 400.
  async create({ password, role, createdById, ...data }: NewAccount): Promise<User> {
    const user = this.userRepository.create({
      ...data,
      roles: [role],
      password: await bcrypt.hash(password, PASSWORD_SALT_ROUNDS),
      ...(createdById && { createdBy: { id: createdById } }),
    });

    try {
      return await this.userRepository.save(user);
    } catch (error) {
      if (isPgError(error, PG_ERROR.UNIQUE_VIOLATION)) {
        throw new BadRequestException(MESSAGES.COMMON.ALREADY_EXISTS);
      }
      throw error;
    }
  }

  // El correo se guarda en minúsculas, así que se compara igual.
  findWithPasswordByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email: email.toLowerCase().trim() },
      select: { id: true, email: true, password: true, fullName: true, roles: true },
    });
  }
}
