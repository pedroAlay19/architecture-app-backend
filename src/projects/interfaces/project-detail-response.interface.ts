import type { BudgetTree } from '../../budget/interfaces/budget-tree.interface';
import type { ProjectStatus } from '../entities/project.entity';
import type { ProjectResidentResponse } from './project-resident-response.interface';

export interface ProjectDetailResponse {
  id: string;
  name: string;
  location: string;
  client: string;
  status: ProjectStatus;
  startDate: string;
  durationDays: number;
  estimatedEndDate: string;
  totalBudget: number;
  createdAt: Date;
  resident: ProjectResidentResponse | null;
  budget: BudgetTree & { hasBudget: boolean };
}
