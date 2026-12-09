import { Module } from '@nestjs/common';
import { BudgetService } from './budget.service';
import { BudgetImportService } from './budget-import.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BudgetCategory } from './entities/budget-category.entity';
import { BudgetItem } from './entities/budget-item.entity';
import { AuthModule } from '../auth/auth.module';
import { ProjectAccessModule } from '../projects/project-access.module';
import { BudgetController } from './budget.controller';
import { BudgetLookup } from './lookups/budget.lookup';
import { CreateBudgetUseCase } from './use-cases/create-budget.use-case';
import { PreviewBudgetImportUseCase } from './use-cases/preview-budget-import.use-case';

@Module({
  imports: [
    AuthModule,
    ProjectAccessModule,
    TypeOrmModule.forFeature([BudgetCategory, BudgetItem]),
  ],
  controllers: [BudgetController],
  providers: [BudgetService, BudgetImportService, BudgetLookup, PreviewBudgetImportUseCase, CreateBudgetUseCase],
  exports: [BudgetLookup],
})
export class BudgetModule {}
