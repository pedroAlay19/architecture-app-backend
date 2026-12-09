import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';

import { PROJECT_LIST_ORDER } from '../constants/project-list.constants';
import { Project } from '../entities/project.entity';
import type { ProjectSyncBatch } from '../interfaces/project-sync-batch.interface';

const PROJECT_SYNC_FIELDS = {
  id: true,
  name: true,
  location: true,
  status: true,
  isActive: true,
  createdAt: true,
} as const;

@Injectable()
export class ProjectSyncService {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
  ) {}

  async syncList(contractorId: string, since?: string): Promise<ProjectSyncBatch> {
    const [{ nextSince }] = await this.projectRepository.query<[{ nextSince: Date }]>(
      'SELECT clock_timestamp() AS "nextSince"',
    );
    const previousCheckpoint = since ? new Date(since) : undefined;
    const contractor = { id: contractorId };
    const isDelta = previousCheckpoint !== undefined && previousCheckpoint <= nextSince;
    const where = isDelta
      ? { contractor, updatedAt: Between(previousCheckpoint, nextSince) }
      : { contractor, isActive: true };
    const projects = await this.projectRepository.find({
      select: PROJECT_SYNC_FIELDS,
      where,
      order: PROJECT_LIST_ORDER,
    });
    return { projects, nextSince, mode: isDelta ? 'delta' : 'full' };
  }
}
