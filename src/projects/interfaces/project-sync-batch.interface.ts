import type { Project } from '../entities/project.entity';

export interface ProjectSyncBatch {
  projects: Pick<Project, 'id' | 'name' | 'location' | 'status' | 'isActive' | 'createdAt'>[];
  nextSince: Date;
  mode: 'full' | 'delta';
}
