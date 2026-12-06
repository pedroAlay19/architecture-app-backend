import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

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
}
