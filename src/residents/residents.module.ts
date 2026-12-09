import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { User } from '../auth/entities/user.entity';
import { ProgressEntry } from '../progress/entities/progress-entry.entity';
import { Project } from '../projects/entities/project.entity';
import { ResidentDirectoryLookup } from './lookups/resident-directory.lookup';
import { ResidentsController } from './residents.controller';
import { ResidentsService } from './residents.service';
import { CreateResidentUseCase } from './use-cases/create-resident.use-case';
import { ListAvailableResidentsUseCase } from './use-cases/list-available-residents.use-case';
import { ListResidentActivityUseCase } from './use-cases/list-resident-activity.use-case';
import { ListResidentsUseCase } from './use-cases/list-residents.use-case';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([User, Project, ProgressEntry])],
  controllers: [ResidentsController],
  providers: [
    ResidentsService,
    ResidentDirectoryLookup,
    ListResidentsUseCase,
    ListAvailableResidentsUseCase,
    CreateResidentUseCase,
    ListResidentActivityUseCase,
  ],
})
export class ResidentsModule {}
