import { Body, Controller, Delete, Put } from '@nestjs/common';

import { GetUser } from '../../auth/decorators/get-user.decorator';
import type { User } from '../../auth/entities/user.entity';
import { ValidRoles } from '../../auth/interfaces/valid-roles';
import { MESSAGES } from '../../common/constants/messages.constants';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { CurrentProject } from '../decorators/current-project.decorator';
import { ProjectAuth } from '../decorators/project-auth.decorator';
import { AssignResidentDto } from '../dto/assign-resident.dto';
import type { Project } from '../entities/project.entity';
import { AssignProjectResidentUseCase } from '../use-cases/assign-project-resident.use-case';
import { RemoveProjectResidentUseCase } from '../use-cases/remove-project-resident.use-case';

// El residente asignado a una obra: un solo recurso que se asigna o se quita.
@Controller('projects/:projectId/resident')
@ProjectAuth(ValidRoles.architect)
export class ProjectResidentController {
  constructor(
    private readonly assignProjectResident: AssignProjectResidentUseCase,
    private readonly removeProjectResident: RemoveProjectResidentUseCase,
  ) {}

  @Put()
  @ResponseMessage(MESSAGES.COMMON.UPDATED)
  assign(@CurrentProject() project: Project, @GetUser() architect: User, @Body() dto: AssignResidentDto) {
    return this.assignProjectResident.execute(project.id, architect.id, dto);
  }

  @Delete()
  @ResponseMessage(MESSAGES.COMMON.DELETED)
  remove(@CurrentProject() project: Project) {
    return this.removeProjectResident.execute(project.id);
  }
}
