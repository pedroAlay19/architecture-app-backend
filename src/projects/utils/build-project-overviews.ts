import type { PlannedItem } from '../../budget/interfaces/planned-item.interface';
import { round2 } from '../../budget/utils/money';
import { averageCappedPercent, itemProgressPercent } from '../../progress/utils/progress-percent';
import type { Project } from '../entities/project.entity';
import type { ProjectOverview } from '../interfaces/project-overview.interface';

export interface OverviewData {
  planned: PlannedItem[];
  executedByItem: Map<string, number>;
  lastProgressByProject: Map<string, Date>;
}

// Mismo criterio que el resumen de avance: promedio simple por rubro, cada uno con tope de 100 %.
export function buildProjectOverviews(projects: Project[], data: OverviewData): ProjectOverview[] {
  const percentsByProject = groupItemPercents(data.planned, data.executedByItem);

  return projects.map((project) => ({
    projectId: project.id,
    progressPercent: averageCappedPercent(percentsByProject.get(project.id) ?? []),
    resident: project.resident ? { id: project.resident.id, fullName: project.resident.fullName } : null,
    lastProgressAt: data.lastProgressByProject.get(project.id)?.toISOString() ?? null,
  }));
}

function groupItemPercents(planned: PlannedItem[], executedByItem: Map<string, number>): Map<string, number[]> {
  const percents = new Map<string, number[]>();

  for (const { projectId, budgetItemId, plannedQuantity } of planned) {
    const executedQuantity = round2(executedByItem.get(budgetItemId) ?? 0);
    const percent = itemProgressPercent(plannedQuantity, executedQuantity);
    percents.set(projectId, [...(percents.get(projectId) ?? []), percent]);
  }
  return percents;
}
