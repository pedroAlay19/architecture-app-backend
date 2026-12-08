import { round2 } from '../../budget/utils/money';
import { averageCappedPercent, itemProgressPercent } from '../../progress/utils/progress-percent';
import type { Project } from '../entities/project.entity';
import type { ProjectOverview } from '../interfaces/project-overview.interface';
import type { ExecutedItemRow, LastProgressRow, PlannedItemRow } from '../lookups/project-overview.lookup';

export interface OverviewRows {
  planned: PlannedItemRow[];
  executed: ExecutedItemRow[];
  lastProgress: LastProgressRow[];
}

// Mismo criterio que el resumen de avance: promedio simple por rubro, cada uno con tope de 100 %.
export function buildProjectOverviews(projects: Project[], rows: OverviewRows): ProjectOverview[] {
  const percentsByProject = groupItemPercents(rows.planned, rows.executed);
  const lastByProject = new Map(rows.lastProgress.map((row) => [row.projectId, row.lastProgressAt]));

  return projects.map((project) => {
    const lastProgressAt = lastByProject.get(project.id);
    return {
      projectId: project.id,
      progressPercent: averageCappedPercent(percentsByProject.get(project.id) ?? []),
      resident: project.resident ? { id: project.resident.id, fullName: project.resident.fullName } : null,
      lastProgressAt: lastProgressAt ? new Date(lastProgressAt).toISOString() : null,
    };
  });
}

function groupItemPercents(planned: PlannedItemRow[], executed: ExecutedItemRow[]): Map<string, number[]> {
  const executedByItem = new Map(executed.map((row) => [row.budgetItemId, Number(row.executedQuantity)]));
  const percents = new Map<string, number[]>();

  for (const { projectId, budgetItemId, plannedQuantity } of planned) {
    const executedQuantity = round2(executedByItem.get(budgetItemId) ?? 0);
    const percent = itemProgressPercent(Number(plannedQuantity), executedQuantity);
    percents.set(projectId, [...(percents.get(projectId) ?? []), percent]);
  }
  return percents;
}
