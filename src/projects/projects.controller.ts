import { Controller, Get, Post, Body, Query, ParseEnumPipe, Patch, Delete, Param, ParseUUIDPipe, ParseDatePipe } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User } from '../auth/entities/user.entity';
import { Auth } from '../auth/decorators/auth.decorator';
import { Project, ProjectStatus } from './entities/project.entity';
import { ResponseMessage } from '../common/decorators/response-message.decorator';
import { MESSAGES } from '../common/constants/messages.constants';
import { ValidRoles } from '../auth/interfaces/valid-roles';
import { ProjectAuth } from './decorators/project-auth.decorator';
import { CurrentProject } from './decorators/current-project.decorator';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post()
  @Auth(ValidRoles.architect)
  @ResponseMessage(MESSAGES.PROJECTS.CREATED)
  create(
    @Body() createProjectDto: CreateProjectDto,
    @GetUser() contractor: User
  ) {
    return this.projectsService.create(createProjectDto, contractor);
  }

  @Get()
  @Auth(ValidRoles.architect)
  @ResponseMessage(MESSAGES.PROJECTS.LIST)
  findAll(
    @GetUser() contractor: User,
    @Query('status', new ParseEnumPipe(ProjectStatus, {optional: true})) status?: ProjectStatus,
    @Query('since', new ParseDatePipe({optional: true})) since?: Date,
  ) {
    return this.projectsService.findAll(contractor, status, since);
  }

  @Get(':projectId')
  @ProjectAuth(ValidRoles.architect)
  @ResponseMessage(MESSAGES.PROJECTS.FOUND)
  findOne(@CurrentProject() project: Project) {
    return this.projectsService.findOne(project);
  }

  @Patch(':projectId')
  @ProjectAuth(ValidRoles.architect)
  @ResponseMessage(MESSAGES.PROJECTS.UPDATED)
  update(
    @CurrentProject() project: Project,
    @Body() updateProjectDto: UpdateProjectDto,
  ) {
    return this.projectsService.update(project, updateProjectDto);
  }

  // Sin ProjectAccessGuard: ese guard no ve los proyectos ya borrados, y repetir
  // un DELETE (reintento del cliente) debe responder bien, no 404.
  @Delete(':projectId')
  @Auth(ValidRoles.architect)
  @ResponseMessage(MESSAGES.PROJECTS.DELETED)
  remove(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @GetUser() contractor: User,
  ) {
    return this.projectsService.remove(projectId, contractor);
  }
}
