import type { User } from '../../auth/entities/user.entity';
import type { Project } from '../../projects/entities/project.entity';
import type { ResidentProject, ResidentResponse } from '../interfaces/resident-response.interface';

// Une los residentes creados por el arquitecto con los asignados a sus obras (incluye cuentas antiguas).
export function buildResidentDirectory(
  created: User[],
  projects: Project[],
  lastProgressByResident: Map<string, Date>,
): ResidentResponse[] {
  const residents = new Map(created.map((user) => [user.id, user]));
  const projectsByResident = new Map<string, ResidentProject[]>();

  for (const project of projects) {
    if (!project.resident) continue;
    residents.set(project.resident.id, project.resident);
    const assigned = projectsByResident.get(project.resident.id) ?? [];
    projectsByResident.set(project.resident.id, [...assigned, { id: project.id, name: project.name }]);
  }

  return [...residents.values()]
    .sort((a, b) => a.fullName.localeCompare(b.fullName))
    .map((user) => ({
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      projects: projectsByResident.get(user.id) ?? [],
      lastProgressAt: lastProgressByResident.get(user.id)?.toISOString() ?? null,
    }));
}
