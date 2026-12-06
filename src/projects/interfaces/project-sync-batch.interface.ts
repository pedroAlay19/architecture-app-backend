import type { Project } from '../entities/project.entity';

export interface ProjectSyncBatch {
  projects: Project[];
  nextSince: Date;
  mode: 'full' | 'delta';
}
