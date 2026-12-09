import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { BudgetModule } from '../budget/budget.module';
import { ProjectAccessModule } from '../projects/project-access.module';
import { ProgressEntry } from './entities/progress-entry.entity';
import { ProgressEntryLookup } from './lookups/progress-entry.lookup';
import { ProgressController } from './progress.controller';
import { ProgressService } from './progress.service';
import { GetFinancialSummaryUseCase } from './use-cases/get-financial-summary.use-case';
import { GetProgressFilterOptionsUseCase } from './use-cases/get-progress-filter-options.use-case';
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
    TypeOrmModule.forFeature([ProgressEntry]),
  ],
  controllers: [ProgressController],
  providers: [
    ProgressService,
    ProgressEntryLookup,
    ListProgressEntriesUseCase,
    GetProgressSummaryUseCase,
    GetFinancialSummaryUseCase,
    GetProgressFilterOptionsUseCase,
    RegisterProgressEntryUseCase,
    UpdateProgressEntryUseCase,
    VoidProgressEntryUseCase,
  ],
})
export class ProgressModule {}
