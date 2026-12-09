import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ArrayContains, Repository } from 'typeorm';

import { User } from '../../auth/entities/user.entity';
import { ValidRoles } from '../../auth/interfaces/valid-roles';
import { ProgressEntry } from '../../progress/entities/progress-entry.entity';
import { Project } from '../../projects/entities/project.entity';

export interface LastProgressRow {
  residentId: string;
  lastProgressAt: Date;
}

@Injectable()
export class ResidentDirectoryLookup {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(ProgressEntry)
    private readonly progressRepository: Repository<ProgressEntry>,
  ) {}

  findCreatedBy(architectId: string): Promise<User[]> {
    return this.userRepository.find({
      where: { createdBy: { id: architectId }, isActive: true, roles: ArrayContains([ValidRoles.resident]) },
      order: { fullName: 'ASC' },
    });
  }

  // Disponible: residente propio sin ninguna obra activa asignada, de cualquier arquitecto.
  findAvailableCreatedBy(architectId: string): Promise<User[]> {
    return this.userRepository.createQueryBuilder('user')
      .leftJoin(Project, 'project', '"project"."residentId" = "user"."id" AND "project"."isActive" = true')
      .where('"user"."createdById" = :architectId', { architectId })
      .andWhere('"user"."isActive" = true')
      .andWhere(':role = ANY("user"."roles")', { role: ValidRoles.resident })
      .andWhere('"project"."id" IS NULL')
      .orderBy('"user"."fullName"', 'ASC')
      .getMany();
  }

  findProjectsWithResident(architectId: string): Promise<Project[]> {
    return this.projectRepository.find({
      where: { contractor: { id: architectId }, isActive: true },
      relations: { resident: true },
      order: { name: 'ASC' },
    });
  }

  findLastProgressByResident(architectId: string): Promise<LastProgressRow[]> {
    return this.progressRepository.createQueryBuilder('entry')
      .innerJoin('entry.project', 'project')
      .innerJoin('project.contractor', 'contractor')
      .innerJoin('entry.recordedBy', 'resident')
      .select('resident.id', 'residentId')
      .addSelect('MAX(entry.recordedAt)', 'lastProgressAt')
      .where('contractor.id = :architectId', { architectId })
      .andWhere('entry.isActive = true')
      .groupBy('resident.id')
      .getRawMany<LastProgressRow>();
  }
}
