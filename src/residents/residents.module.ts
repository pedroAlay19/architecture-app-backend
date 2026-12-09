import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { ProgressModule } from '../progress/progress.module';
import { ProjectAccessModule } from '../projects/project-access.module';
import { ResidentsController } from './residents.controller';
import { ResidentsService } from './residents.service';
import { CreateResidentUseCase } from './use-cases/create-resident.use-case';

@Module({
  imports: [AuthModule, ProjectAccessModule, ProgressModule],
  controllers: [ResidentsController],
  providers: [ResidentsService, CreateResidentUseCase],
})
export class ResidentsModule {}
