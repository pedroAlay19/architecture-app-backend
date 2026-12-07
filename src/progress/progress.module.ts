import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { BudgetModule } from '../budget/budget.module';
import { ProjectAccessModule } from '../projects/project-access.module';
import { ProgressEntry } from './entities/progress-entry.entity';
import { ProgressController } from './progress.controller';
import { ProgressService } from './progress.service';
import { RegisterProgressEntryUseCase } from './use-cases/register-progress-entry.use-case';

@Module({
  imports: [
    AuthModule,
    ProjectAccessModule,
    BudgetModule,
    TypeOrmModule.forFeature([ProgressEntry]),
  ],
  controllers: [ProgressController],
  providers: [ProgressService, RegisterProgressEntryUseCase],
})
export class ProgressModule {}
