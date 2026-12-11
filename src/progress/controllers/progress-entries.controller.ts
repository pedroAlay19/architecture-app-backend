import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';

import { GetUser } from '../../auth/decorators/get-user.decorator';
import { ValidRoles } from '../../auth/interfaces/valid-roles';
import type { User } from '../../auth/entities/user.entity';
import { MESSAGES } from '../../common/constants/messages.constants';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { CurrentProject } from '../../projects/decorators/current-project.decorator';
import { ProjectAuth } from '../../projects/decorators/project-auth.decorator';
import type { Project } from '../../projects/entities/project.entity';
import { CreateProgressEntryDto } from '../dto/create-progress-entry.dto';
import { FindProgressQueryDto } from '../dto/find-progress-query.dto';
import { UpdateProgressEntryDto } from '../dto/update-progress-entry.dto';
import { progressPhotosInterceptor } from '../interceptors/progress-photos.interceptor';
import { progressPhotosPipe } from '../pipes/progress-photos.pipe';
import { ProgressService } from '../progress.service';
import { RegisterProgressEntryUseCase } from '../use-cases/register-progress-entry.use-case';
import { UpdateProgressEntryUseCase } from '../use-cases/update-progress-entry.use-case';
import { VoidProgressEntryUseCase } from '../use-cases/void-progress-entry.use-case';

// Registro, consulta, edición y anulación de los avances de una obra.
@Controller('projects/:projectId/progress')
@ProjectAuth(ValidRoles.architect, ValidRoles.resident)
export class ProgressEntriesController {
  constructor(
    private readonly progressService: ProgressService,
    private readonly registerProgressEntry: RegisterProgressEntryUseCase,
    private readonly updateProgressEntry: UpdateProgressEntryUseCase,
    private readonly voidProgressEntry: VoidProgressEntryUseCase,
  ) {}

  // Acepta JSON o multipart con el campo `photos` (opcional).
  @Post()
  @ResponseMessage(MESSAGES.COMMON.CREATED)
  @UseInterceptors(progressPhotosInterceptor())
  create(
    @CurrentProject() project: Project,
    @GetUser() recordedBy: User,
    @Body() dto: CreateProgressEntryDto,
    @UploadedFiles(progressPhotosPipe()) photos: Express.Multer.File[] = [],
  ) {
    return this.registerProgressEntry.execute(project.id, recordedBy, dto, photos);
  }

  @Get()
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  findAll(@CurrentProject() project: Project, @Query() query: FindProgressQueryDto) {
    return this.progressService.findAll(project.id, query);
  }

  @Get(':progressId')
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  findOne(@CurrentProject() project: Project, @Param('progressId', ParseUUIDPipe) progressId: string) {
    return this.progressService.findOne(project.id, progressId);
  }

  // Acepta JSON o multipart: `removedPhotoIds` quita fotos y `photos` agrega nuevas.
  @Patch(':progressId')
  @ResponseMessage(MESSAGES.COMMON.UPDATED)
  @UseInterceptors(progressPhotosInterceptor())
  update(
    @CurrentProject() project: Project,
    @Param('progressId', ParseUUIDPipe) progressId: string,
    @Body() dto: UpdateProgressEntryDto,
    @UploadedFiles(progressPhotosPipe()) photos: Express.Multer.File[] = [],
  ) {
    return this.updateProgressEntry.execute(project.id, progressId, dto, photos);
  }

  @Delete(':progressId')
  @ResponseMessage(MESSAGES.COMMON.DEACTIVATED)
  deactivate(@CurrentProject() project: Project, @Param('progressId', ParseUUIDPipe) progressId: string) {
    return this.voidProgressEntry.execute(project.id, progressId);
  }
}
