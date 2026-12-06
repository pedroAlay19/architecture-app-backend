import { BadRequestException, CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { User } from '../entities/user.entity';
import { META_ROLES } from '../decorators/role-protected.decorator';
import { MESSAGES } from '../../common/constants/messages.constants';

@Injectable()
export class UserRoleGuard implements CanActivate {

  constructor(
    private readonly reflector: Reflector
  ){}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {

    const validRoles: string[] = this.reflector.get(META_ROLES, context.getHandler());
    const req = context.switchToHttp().getRequest()
    const user = req.user as User;

    if (!validRoles) return true;
    if (validRoles.length === 0) return true; 

    if (!user)
      throw new BadRequestException(MESSAGES.COMMON.INVALID_REQUEST);

    for (const role of user.roles) {
      if (validRoles.includes(role)) {
        return true;
      }
    }

    throw new ForbiddenException(MESSAGES.COMMON.FORBIDDEN);
  }
}
