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

  findActiveOwnedProject(projectId: string, userId: string): Promise<Project | null> {
    return this.projectRepository.findOne({
      where: { id: projectId, contractor: { id: userId }, isActive: true },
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
