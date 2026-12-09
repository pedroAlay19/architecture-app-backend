import type { Project } from '../entities/project.entity';

// Vista del residente: sin montos del presupuesto.
export type AssignedProject = Pick<
  Project,
  | 'id'
  | 'name'
  | 'location'
  | 'client'
  | 'startDate'
  | 'durationDays'
  | 'estimatedEndDate'
  | 'status'
  | 'isActive'
  | 'createdAt'
  | 'updatedAt'
>;
