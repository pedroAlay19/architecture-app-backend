import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { EntityManager } from 'typeorm';

import { MESSAGES } from '../../common/constants/messages.constants';
import { Project } from '../entities/project.entity';

@Injectable()
export class ProjectAccessLookup {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
  ) {}

  findActiveAccessibleProject(
    projectId: string,
    userId: string,
    asResident = false,
  ): Promise<Project | null> {
    const owned = { id: projectId, contractor: { id: userId }, isActive: true };
    if (!asResident) return this.projectRepository.findOne({ where: owned });

    return this.projectRepository.findOne({
      where: [owned, { id: projectId, resident: { id: userId }, isActive: true }],
    });
  }

  async assertActiveForUpdate(projectId: string, manager: EntityManager): Promise<Project> {
    const project = await manager.findOne(Project, {
      where: { id: projectId, isActive: true },
      lock: { mode: 'pessimistic_write' },
    });
    if (!project) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);
    return project;
  }
}
