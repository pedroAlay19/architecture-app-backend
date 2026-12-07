import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';

import { Project } from '../entities/project.entity';
import { ProjectAccessLookup } from '../lookups/project-access.lookup';

@Injectable()
export class RemoveProjectResidentUseCase {
  constructor(
    private readonly dataSource: DataSource,
    private readonly projectAccessLookup: ProjectAccessLookup,
  ) {}

  execute(projectId: string): Promise<void> {
    return this.dataSource.transaction(async (manager: EntityManager) => {
      await this.projectAccessLookup.assertActiveForUpdate(projectId, manager);
      await manager.update(Project, { id: projectId }, { resident: null });
    });
  }
}
