import type { User } from '../../auth/entities/user.entity';
import type { Project } from '../../projects/entities/project.entity';
import type { ResidentProject, ResidentResponse } from '../interfaces/resident-response.interface';
import type { LastProgressRow } from '../lookups/resident-directory.lookup';

// Une los residentes creados por el arquitecto con los asignados a sus obras (incluye cuentas antiguas).
export function buildResidentDirectory(
  created: User[],
  projects: Project[],
  lastProgress: LastProgressRow[],
): ResidentResponse[] {
  const residents = new Map(created.map((user) => [user.id, user]));
  const projectsByResident = new Map<string, ResidentProject[]>();

  for (const project of projects) {
    if (!project.resident) continue;
    residents.set(project.resident.id, project.resident);
    const assigned = projectsByResident.get(project.resident.id) ?? [];
    projectsByResident.set(project.resident.id, [...assigned, { id: project.id, name: project.name }]);
  }

  const lastByResident = new Map(lastProgress.map((row) => [row.residentId, row.lastProgressAt]));
  return [...residents.values()]
    .sort((a, b) => a.fullName.localeCompare(b.fullName))
    .map((user) => ({
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      projects: projectsByResident.get(user.id) ?? [],
      lastProgressAt: toIsoOrNull(lastByResident.get(user.id)),
    }));
}

function toIsoOrNull(value: Date | string | undefined): string | null {
  if (value === undefined) return null;
  return new Date(value).toISOString();
}
