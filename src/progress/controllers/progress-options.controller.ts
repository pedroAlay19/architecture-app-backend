import { Controller, Get, Query } from '@nestjs/common';

import { GetUser } from '../../auth/decorators/get-user.decorator';
import { ValidRoles } from '../../auth/interfaces/valid-roles';
import type { User } from '../../auth/entities/user.entity';
import { MESSAGES } from '../../common/constants/messages.constants';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { CurrentProject } from '../../projects/decorators/current-project.decorator';
import { ProjectAuth } from '../../projects/decorators/project-auth.decorator';
import type { Project } from '../../projects/entities/project.entity';
import { FindRecordableItemsQueryDto } from '../dto/find-recordable-items-query.dto';
import { ProgressService } from '../progress.service';

// Opciones para el formulario de avance y los filtros del listado.
@Controller('projects/:projectId/progress')
@ProjectAuth(ValidRoles.architect, ValidRoles.resident)
export class ProgressOptionsController {
  constructor(private readonly progressService: ProgressService) {}

  @Get('budget-items')
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  recordableItems(@CurrentProject() project: Project, @Query() query: FindRecordableItemsQueryDto) {
    return this.progressService.findRecordableItems(project.id, query);
  }

  @Get('filter-options')
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  filterOptions(@CurrentProject() project: Project, @GetUser() user: User) {
    return this.progressService.findFilterOptions(project.id, user);
  }
}
