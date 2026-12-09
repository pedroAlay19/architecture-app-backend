import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { BudgetModule } from '../budget/budget.module';
import { ProjectAccessModule } from '../projects/project-access.module';
import { ProgressEntry } from './entities/progress-entry.entity';
import { ProgressPhoto } from './entities/progress-photo.entity';
import { ProgressEntryLookup } from './lookups/progress-entry.lookup';
import { ProgressController } from './progress.controller';
import { ProgressService } from './progress.service';
import { ProgressPhotosService } from './services/progress-photos.service';
import { GetFinancialSummaryUseCase } from './use-cases/get-financial-summary.use-case';
import { GetProgressSummaryUseCase } from './use-cases/get-progress-summary.use-case';
import { ListProgressEntriesUseCase } from './use-cases/list-progress-entries.use-case';
import { RegisterProgressEntryUseCase } from './use-cases/register-progress-entry.use-case';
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
    ProgressPhotosService,
    ProgressEntryLookup,
    ListProgressEntriesUseCase,
    GetProgressSummaryUseCase,
    GetFinancialSummaryUseCase,
    RegisterProgressEntryUseCase,
    UpdateProgressEntryUseCase,
    VoidProgressEntryUseCase,
  ],
})
export class ProgressModule {}
