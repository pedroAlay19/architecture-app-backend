import { Controller, Get, Post, Body, Query, Patch, Delete, Param, ParseUUIDPipe, Res } from '@nestjs/common';
import type { Response } from 'express';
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

@Controller('projects')
export class ProjectsController {
  constructor(
    private readonly projectsService: ProjectsService,
    private readonly projectSyncService: ProjectSyncService,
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
  async syncList(
    @GetUser() contractor: User,
    @Query() query: SyncProjectsQueryDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { projects, nextSince, mode } = await this.projectSyncService.syncList(contractor.id, query.since);
    response.setHeader('X-Projects-Sync-Until', nextSince.toISOString());
    response.setHeader('X-Projects-Sync-Mode', mode);
    return projects;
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
    @GetUser() contractor: User,
  ) {
    return this.projectsService.update(project, updateProjectDto, contractor.id);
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
