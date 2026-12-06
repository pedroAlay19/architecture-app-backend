import {
  CanActivate, ExecutionContext, Injectable, NotFoundException, UnauthorizedException,
} from '@nestjs/common';
import { isUUID } from 'class-validator';

import { MESSAGES } from '../../common/constants/messages.constants';
import { ProjectAccessLookup } from '../lookups/project-access.lookup';
import type { ProjectRequest } from '../interfaces/project-request.interface';

@Injectable()
export class ProjectAccessGuard implements CanActivate {
  constructor(private readonly projectAccessLookup: ProjectAccessLookup) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ProjectRequest>();
    const user = request.user;
    const projectId = request.params.projectId as string;

    if (!user) throw new UnauthorizedException();
    if (!isUUID(projectId)) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);

    const project = await this.projectAccessLookup.findActiveOwnedProject(projectId, user.id);
    if (!project) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);

    request.project = project;
    return true;
  }
}
