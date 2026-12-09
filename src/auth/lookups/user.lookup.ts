import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ArrayContains, Repository } from 'typeorm';

import { User } from '../entities/user.entity';
import { ValidRoles } from '../interfaces/valid-roles';

@Injectable()
export class UserLookup {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  findActiveResidentCreatedBy(residentId: string, architectId: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: {
        id: residentId,
        isActive: true,
        roles: ArrayContains([ValidRoles.resident]),
        createdBy: { id: architectId },
      },
    });
  }
}
