import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from '../auth/entities/user.entity';
import { ValidRoles } from '../auth/interfaces/valid-roles';
import { MESSAGES } from '../common/constants/messages.constants';
import { Project } from '../projects/entities/project.entity';
import type { ResidentContactResponse } from './interfaces/resident-contact-response.interface';
import { toResidentContactResponse } from './mappers/resident-contact.mapper';

@Injectable()
export class ResidentsService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // Disponible: residente propio sin ninguna obra activa asignada, de cualquier arquitecto.
  async findAvailable(architectId: string): Promise<ResidentContactResponse[]> {
    const residents = await this.userRepository.createQueryBuilder('user')
      .leftJoin(Project, 'project', '"project"."residentId" = "user"."id" AND "project"."isActive" = true')
      .where('"user"."createdById" = :architectId', { architectId })
      .andWhere('"user"."isActive" = true')
      .andWhere(':role = ANY("user"."roles")', { role: ValidRoles.resident })
      .andWhere('"project"."id" IS NULL')
      .orderBy('"user"."fullName"', 'ASC')
      .getMany();
    return residents.map(toResidentContactResponse);
  }

  // Mismo alcance que el directorio: residentes creados por el arquitecto o asignados a sus obras activas.
  async findOne(architectId: string, residentId: string): Promise<ResidentContactResponse> {
    const resident = await this.userRepository.createQueryBuilder('user')
      .leftJoin(
        Project,
        'project',
        '"project"."residentId" = "user"."id" AND "project"."isActive" = true AND "project"."contractorId" = :architectId',
        { architectId },
      )
      .where('"user"."id" = :residentId', { residentId })
      .andWhere('"user"."isActive" = true')
      .andWhere(':role = ANY("user"."roles")', { role: ValidRoles.resident })
      .andWhere('("user"."createdById" = :architectId OR "project"."id" IS NOT NULL)', { architectId })
      .getOne();
    if (!resident) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);
    return toResidentContactResponse(resident);
  }
}
