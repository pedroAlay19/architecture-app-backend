import type { Request } from 'express';

import type { User } from '../../auth/entities/user.entity';
import type { Project } from '../entities/project.entity';

export interface ProjectRequest extends Request {
  user?: User;
  project?: Project;
}
