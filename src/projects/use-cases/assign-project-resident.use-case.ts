import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';

import { ValidRoles } from '../../auth/interfaces/valid-roles';
import { UserLookup } from '../../auth/lookups/user.lookup';
import { MESSAGES } from '../../common/constants/messages.constants';
import { AssignResidentDto } from '../dto/assign-resident.dto';
import { Project } from '../entities/project.entity';
import type { ProjectResidentResponse } from '../interfaces/project-resident-response.interface';
import { ProjectAccessLookup } from '../lookups/project-access.lookup';
import { toProjectResidentResponse } from '../mappers/project-resident.mapper';

@Injectable()
export class AssignProjectResidentUseCase {
  constructor(
    private readonly dataSource: DataSource,
    private readonly userLookup: UserLookup,
    private readonly projectAccessLookup: ProjectAccessLookup,
  ) {}

  async execute(projectId: string, dto: AssignResidentDto): Promise<ProjectResidentResponse> {
    const resident = await this.userLookup.findActiveByEmailAndRole(dto.email, ValidRoles.resident);
    if (!resident) throw new NotFoundException(MESSAGES.RULES.RESIDENT_NOT_FOUND);

    // Una obra tiene un solo residente: asignar otro reemplaza al anterior.
    await this.dataSource.transaction(async (manager: EntityManager) => {
      await this.projectAccessLookup.assertActiveForUpdate(projectId, manager);
      await manager.update(Project, { id: projectId }, { resident: { id: resident.id } });
    });
    return toProjectResidentResponse(resident);
  }
}
