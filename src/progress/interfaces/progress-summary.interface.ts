import type { Project } from '../../projects/entities/project.entity';

export interface ProgressSummaryItem {
  budgetItemId: string;
  code: string | null;
  description: string;
  unit: string;
  plannedQuantity: number;
  executedQuantity: number;
  remainingQuantity: number;
  progressPercent: number;
}

export interface ProgressSummaryCategory {
  id: string;
  name: string;
  progressPercent: number;
  items: ProgressSummaryItem[];
}

// Sin montos: lo consumen el arquitecto y el residente.
export interface ProgressSummary {
  project: Pick<Project, 'id' | 'name' | 'location' | 'status'>;
  progressPercent: number;
  categories: ProgressSummaryCategory[];
}
