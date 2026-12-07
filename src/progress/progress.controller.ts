import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';

import { GetUser } from '../auth/decorators/get-user.decorator';
import { ValidRoles } from '../auth/interfaces/valid-roles';
import type { User } from '../auth/entities/user.entity';
import { MESSAGES } from '../common/constants/messages.constants';
import { ResponseMessage } from '../common/decorators/response-message.decorator';
import { CurrentProject } from '../projects/decorators/current-project.decorator';
import { ProjectAuth } from '../projects/decorators/project-auth.decorator';
import type { Project } from '../projects/entities/project.entity';
import { CreateProgressEntryDto } from './dto/create-progress-entry.dto';
import { FindProgressQueryDto } from './dto/find-progress-query.dto';
import { UpdateProgressEntryDto } from './dto/update-progress-entry.dto';
import { ProgressService } from './progress.service';
import { RegisterProgressEntryUseCase } from './use-cases/register-progress-entry.use-case';

@Controller('projects/:projectId/progress')
@ProjectAuth(ValidRoles.architect)
export class ProgressController {
  constructor(
    private readonly progressService: ProgressService,
    private readonly registerProgressEntry: RegisterProgressEntryUseCase,
  ) {}

  @Post()
  @ResponseMessage(MESSAGES.COMMON.CREATED)
  create(
    @CurrentProject() project: Project,
    @GetUser() recordedBy: User,
    @Body() dto: CreateProgressEntryDto,
  ) {
    return this.registerProgressEntry.execute(project.id, recordedBy, dto);
  }

  @Get()
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  findAll(
    @CurrentProject() project: Project,
    @Query() query: FindProgressQueryDto,
  ) {
    return this.progressService.findAll(project.id, query);
  }

  @Get('summary')
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  summary(@CurrentProject() project: Project) {
    return this.progressService.summary(project.id);
  }

  @Patch(':progressId')
  @ResponseMessage(MESSAGES.COMMON.UPDATED)
  update(
    @CurrentProject() project: Project,
    @Param('progressId', ParseUUIDPipe) progressId: string,
    @Body() dto: UpdateProgressEntryDto,
  ) {
    return this.progressService.update(project.id, progressId, dto);
  }

  @Delete(':progressId')
  @ResponseMessage(MESSAGES.COMMON.DEACTIVATED)
  deactivate(
    @CurrentProject() project: Project,
    @Param('progressId', ParseUUIDPipe) progressId: string,
  ) {
    return this.progressService.deactivate(project.id, progressId);
  }
}
