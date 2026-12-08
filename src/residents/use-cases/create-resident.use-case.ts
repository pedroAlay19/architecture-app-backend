import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';

import { User } from '../../auth/entities/user.entity';
import { ValidRoles } from '../../auth/interfaces/valid-roles';
import { MESSAGES } from '../../common/constants/messages.constants';
import { CreateResidentDto } from '../dto/create-resident.dto';
import type { ResidentResponse } from '../interfaces/resident-response.interface';

const PASSWORD_SALT_ROUNDS = 10;
const UNIQUE_VIOLATION = '23505';

@Injectable()
export class CreateResidentUseCase {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async execute(architectId: string, dto: CreateResidentDto): Promise<ResidentResponse> {
    const resident = this.userRepository.create({
      email: dto.email,
      fullName: dto.fullName,
      roles: [ValidRoles.resident],
      password: await bcrypt.hash(dto.password, PASSWORD_SALT_ROUNDS),
      createdBy: { id: architectId },
    });
    const saved = await this.userRepository.save(resident).catch(rejectDuplicateEmail);

    return { id: saved.id, fullName: saved.fullName, email: saved.email, projects: [], lastProgressAt: null };
  }
}

function rejectDuplicateEmail(error: unknown): never {
  if (typeof error === 'object' && error !== null && 'code' in error && error.code === UNIQUE_VIOLATION) {
    throw new BadRequestException(MESSAGES.COMMON.ALREADY_EXISTS);
  }
  throw error;
}
