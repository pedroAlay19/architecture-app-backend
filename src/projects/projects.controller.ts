import { Controller, Get, Post, Put, Body, Query, Patch, Delete, Param, ParseUUIDPipe } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User } from '../auth/entities/user.entity';
import { Auth } from '../auth/decorators/auth.decorator';
import { Project } from './entities/project.entity';
import { FindProjectsQueryDto } from './dto/find-projects-query.dto';
import { ResponseMessage } from '../common/decorators/response-message.decorator';
import { MESSAGES } from '../common/constants/messages.constants';
import { ValidRoles } from '../auth/interfaces/valid-roles';
import { ProjectAuth } from './decorators/project-auth.decorator';
import { CurrentProject } from './decorators/current-project.decorator';
import { SyncProjectsQueryDto } from './dto/sync-projects-query.dto';
import { ProjectSyncService } from './services/project-sync.service';
import { AssignResidentDto } from './dto/assign-resident.dto';
import { AssignProjectResidentUseCase } from './use-cases/assign-project-resident.use-case';
import { RemoveProjectResidentUseCase } from './use-cases/remove-project-resident.use-case';
import { GetProjectOverviewsUseCase } from './use-cases/get-project-overviews.use-case';

@Controller('projects')
export class ProjectsController {
  constructor(
    private readonly projectsService: ProjectsService,
    private readonly projectSyncService: ProjectSyncService,
    private readonly assignProjectResident: AssignProjectResidentUseCase,
    private readonly removeProjectResident: RemoveProjectResidentUseCase,
    private readonly getProjectOverviews: GetProjectOverviewsUseCase,
  ) {}

  @Post()
  @Auth(ValidRoles.architect)
  @ResponseMessage(MESSAGES.COMMON.CREATED)
  create(
    @Body() createProjectDto: CreateProjectDto,
    @GetUser() contractor: User
  ) {
    return this.projectsService.create(createProjectDto, contractor);
  }

  @Get()
  @Auth(ValidRoles.architect)
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  findAll(
    @GetUser() contractor: User,
    @Query() query: FindProjectsQueryDto,
  ) {
    return this.projectsService.findAll(contractor, query);
  }

  @Get('sync')
  @Auth(ValidRoles.architect)
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  syncList(
    @GetUser() contractor: User,
    @Query() query: SyncProjectsQueryDto,
  ) {
    return this.projectSyncService.syncList(contractor.id, query.since);
  }

  // Debe declararse antes de ':projectId' para que Nest no la tome como id.
  @Get('overview')
  @Auth(ValidRoles.architect)
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  overview(@GetUser() contractor: User) {
    return this.getProjectOverviews.execute(contractor.id);
  }

  @Get('assigned')
  @Auth(ValidRoles.resident)
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  findAssigned(@GetUser() resident: User) {
    return this.projectsService.findAssigned(resident);
  }

  @Get(':projectId')
  @ProjectAuth(ValidRoles.architect)
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  findOne(@CurrentProject() project: Project) {
    return this.projectsService.findOne(project);
  }

  @Patch(':projectId')
  @ProjectAuth(ValidRoles.architect)
  @ResponseMessage(MESSAGES.COMMON.UPDATED)
  update(
    @CurrentProject() project: Project,
    @Body() updateProjectDto: UpdateProjectDto,
  ) {
    return this.projectsService.update(project, updateProjectDto);
  }

  @Put(':projectId/resident')
  @ProjectAuth(ValidRoles.architect)
  @ResponseMessage(MESSAGES.COMMON.UPDATED)
  assignResident(
    @CurrentProject() project: Project,
    @GetUser() architect: User,
    @Body() dto: AssignResidentDto,
  ) {
    return this.assignProjectResident.execute(project.id, architect.id, dto);
  }

  @Delete(':projectId/resident')
  @ProjectAuth(ValidRoles.architect)
  @ResponseMessage(MESSAGES.COMMON.DELETED)
  removeResident(@CurrentProject() project: Project) {
    return this.removeProjectResident.execute(project.id);
  }

  // Sin ProjectAccessGuard: ese guard no ve los proyectos ya borrados, y repetir
  // un DELETE (reintento del cliente) debe responder bien, no 404.
  @Delete(':projectId')
  @Auth(ValidRoles.architect)
  @ResponseMessage(MESSAGES.COMMON.DEACTIVATED)
  remove(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @GetUser() contractor: User,
  ) {
    return this.projectsService.remove(projectId, contractor);
  }
}
