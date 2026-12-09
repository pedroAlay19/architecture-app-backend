import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { BudgetModule } from '../budget/budget.module';
import { ProjectAccessModule } from '../projects/project-access.module';
import { ProgressEntry } from './entities/progress-entry.entity';
import { ProgressPhoto } from './entities/progress-photo.entity';
import { ProgressEntryLookup } from './lookups/progress-entry.lookup';
import { ProgressLookup } from './lookups/progress.lookup';
import { ProgressController } from './progress.controller';
import { ProgressService } from './progress.service';
import { PhotoStorageService } from './services/photo-storage.service';
import { AddProgressPhotosUseCase } from './use-cases/add-progress-photos.use-case';
import { RegisterProgressEntryUseCase } from './use-cases/register-progress-entry.use-case';
import { RemoveProgressPhotoUseCase } from './use-cases/remove-progress-photo.use-case';
import { UpdateProgressEntryUseCase } from './use-cases/update-progress-entry.use-case';
import { VoidProgressEntryUseCase } from './use-cases/void-progress-entry.use-case';

@Module({
  imports: [
    AuthModule,
    ProjectAccessModule,
    BudgetModule,
    TypeOrmModule.forFeature([ProgressEntry, ProgressPhoto]),
  ],
  controllers: [ProgressController],
  providers: [
    ProgressService,
    PhotoStorageService,
    ProgressLookup,
    ProgressEntryLookup,
    RegisterProgressEntryUseCase,
    UpdateProgressEntryUseCase,
    VoidProgressEntryUseCase,
    AddProgressPhotosUseCase,
    RemoveProgressPhotoUseCase,
  ],
  exports: [ProgressLookup],
})
export class ProgressModule {}
