import type { BudgetTree } from '../../budget/interfaces/budget-tree.interface';
import type { User } from '../../auth/entities/user.entity';
import type { Project } from '../entities/project.entity';
import type { ProjectDetailResponse } from '../interfaces/project-detail-response.interface';
import { toProjectResidentResponse } from './project-resident.mapper';

export function toProjectDetailResponse(
  project: Project,
  resident: User | null,
  budget: BudgetTree,
): ProjectDetailResponse {
  return {
    id: project.id,
    name: project.name,
    location: project.location,
    client: project.client,
    status: project.status,
    startDate: project.startDate,
    durationDays: project.durationDays,
    estimatedEndDate: project.estimatedEndDate,
    totalBudget: project.totalBudget,
    createdAt: project.createdAt,
    resident: resident ? toProjectResidentResponse(resident) : null,
    budget: { ...budget, hasBudget: budget.categories.length > 0 },
  };
}
