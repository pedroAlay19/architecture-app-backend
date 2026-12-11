import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { BudgetModule } from '../budget/budget.module';
import { ProjectAccessModule } from '../projects/project-access.module';
import { ProgressEntry } from './entities/progress-entry.entity';
import { ProgressPhoto } from './entities/progress-photo.entity';
import { ProgressEntryLookup } from './lookups/progress-entry.lookup';
import { ProgressLookup } from './lookups/progress.lookup';
import { ProgressEntriesController } from './controllers/progress-entries.controller';
import { ProgressOptionsController } from './controllers/progress-options.controller';
import { ProgressPhotosController } from './controllers/progress-photos.controller';
import { ProgressSummaryController } from './controllers/progress-summary.controller';
import { ProgressService } from './progress.service';
import { PhotoStorageService } from './services/photo-storage.service';
import { RegisterProgressEntryUseCase } from './use-cases/register-progress-entry.use-case';
import { UpdateProgressEntryUseCase } from './use-cases/update-progress-entry.use-case';
import { VoidProgressEntryUseCase } from './use-cases/void-progress-entry.use-case';

@Module({
  imports: [AuthModule, ProjectAccessModule, BudgetModule, TypeOrmModule.forFeature([ProgressEntry, ProgressPhoto])],
  // Las rutas fijas (summary, budget-items…) se registran antes que ':progressId':
  // Express usa la primera ruta que coincide.
  controllers: [
    ProgressSummaryController,
    ProgressOptionsController,
    ProgressEntriesController,
    ProgressPhotosController,
  ],
  providers: [
    ProgressService,
    PhotoStorageService,
    ProgressLookup,
    ProgressEntryLookup,
    RegisterProgressEntryUseCase,
    UpdateProgressEntryUseCase,
    VoidProgressEntryUseCase,
  ],
  exports: [ProgressLookup],
})
export class ProgressModule {}
