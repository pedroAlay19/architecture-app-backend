import { Controller, Get } from '@nestjs/common';

import { RoleProtected } from '../../auth/decorators/role-protected.decorator';
import { ValidRoles } from '../../auth/interfaces/valid-roles';
import { MESSAGES } from '../../common/constants/messages.constants';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { CurrentProject } from '../../projects/decorators/current-project.decorator';
import { ProjectAuth } from '../../projects/decorators/project-auth.decorator';
import type { Project } from '../../projects/entities/project.entity';
import { ProgressService } from '../progress.service';

// Resúmenes de solo lectura del avance de una obra.
@Controller('projects/:projectId/progress')
@ProjectAuth(ValidRoles.architect, ValidRoles.resident)
export class ProgressSummaryController {
  constructor(private readonly progressService: ProgressService) {}

  @Get('summary')
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  summary(@CurrentProject() project: Project) {
    return this.progressService.getSummary(project);
  }

  // Solo el arquitecto: el residente no recibe precios.
  @Get('financial-summary')
  @RoleProtected(ValidRoles.architect)
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  financialSummary(@CurrentProject() project: Project) {
    return this.progressService.getFinancialSummary(project.id);
  }
}
