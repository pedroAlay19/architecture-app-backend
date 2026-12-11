import { Controller, Get, Header, Param, ParseUUIDPipe } from '@nestjs/common';

import { ValidRoles } from '../../auth/interfaces/valid-roles';
import { CurrentProject } from '../../projects/decorators/current-project.decorator';
import { ProjectAuth } from '../../projects/decorators/project-auth.decorator';
import type { Project } from '../../projects/entities/project.entity';
import { ProgressService } from '../progress.service';

@Controller('projects/:projectId/progress/:progressId/photos')
@ProjectAuth(ValidRoles.architect, ValidRoles.resident)
export class ProgressPhotosController {
  constructor(private readonly progressService: ProgressService) {}

  // Los nombres son UUID: una foto nunca cambia, así que el teléfono puede guardarla en caché.
  @Get(':photoId')
  @Header('Cache-Control', 'private, max-age=31536000, immutable')
  photo(
    @CurrentProject() project: Project,
    @Param('progressId', ParseUUIDPipe) progressId: string,
    @Param('photoId', ParseUUIDPipe) photoId: string,
  ) {
    return this.progressService.getPhotoFile(project.id, progressId, photoId);
  }
}
