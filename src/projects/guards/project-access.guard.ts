import {
  CanActivate, ExecutionContext, Injectable, NotFoundException, UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { isUUID } from 'class-validator';

import { META_ROLES } from '../../auth/decorators/role-protected.decorator';
import { ValidRoles } from '../../auth/interfaces/valid-roles';
import { MESSAGES } from '../../common/constants/messages.constants';
import { ProjectAccessLookup } from '../lookups/project-access.lookup';
import type { ProjectRequest } from '../interfaces/project-request.interface';

@Injectable()
export class ProjectAccessGuard implements CanActivate {
  constructor(
    private readonly projectAccessLookup: ProjectAccessLookup,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ProjectRequest>();
    const user = request.user;
    const projectId = request.params.projectId as string;

    if (!user) throw new UnauthorizedException();
    if (!isUUID(projectId)) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);

    // El residente entra solo a la obra asignada y solo en rutas que lo permiten.
    const routeRoles = this.reflector.getAllAndOverride<ValidRoles[] | undefined>(
      META_ROLES,
      [context.getHandler(), context.getClass()],
    ) ?? [];
    const asResident = routeRoles.includes(ValidRoles.resident)
      && (user.roles ?? []).includes(ValidRoles.resident);

    const project = await this.projectAccessLookup.findActiveAccessibleProject(
      projectId,
      user.id,
      asResident,
    );
    if (!project) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);

    request.project = project;
    return true;
  }
}
