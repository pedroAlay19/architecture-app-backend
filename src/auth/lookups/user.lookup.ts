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

  findActiveByEmailAndRole(email: string, role: ValidRoles): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email: email.toLowerCase().trim(), isActive: true, roles: ArrayContains([role]) },
    });
  }
}
