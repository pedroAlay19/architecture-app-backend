import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ArrayContains, Repository } from 'typeorm';

import { User } from '../entities/user.entity';
import { ValidRoles } from '../interfaces/valid-roles';

const ACTIVE_RESIDENT = { isActive: true, roles: ArrayContains([ValidRoles.resident]) };

@Injectable()
export class UserLookup {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  findActiveResidentCreatedBy(residentId: string, architectId: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { ...ACTIVE_RESIDENT, id: residentId, createdBy: { id: architectId } },
    });
  }

  findResidentsCreatedBy(architectId: string): Promise<User[]> {
    return this.userRepository.find({
      where: { ...ACTIVE_RESIDENT, createdBy: { id: architectId } },
      order: { fullName: 'ASC' },
    });
  }

  findActiveResident(residentId: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { ...ACTIVE_RESIDENT, id: residentId },
      relations: { createdBy: true },
    });
  }
}
