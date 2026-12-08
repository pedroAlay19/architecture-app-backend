import { Module } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { ProjectsController } from './projects.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Project } from './entities/project.entity';
import { AuthModule } from '../auth/auth.module';
import { BudgetModule } from '../budget/budget.module';
import { ProjectAccessModule } from './project-access.module';
import { ProjectSyncService } from './services/project-sync.service';
import { AssignProjectResidentUseCase } from './use-cases/assign-project-resident.use-case';
import { RemoveProjectResidentUseCase } from './use-cases/remove-project-resident.use-case';
import { GetProjectOverviewsUseCase } from './use-cases/get-project-overviews.use-case';
import { ProjectOverviewLookup } from './lookups/project-overview.lookup';
import { BudgetItem } from '../budget/entities/budget-item.entity';
import { ProgressEntry } from '../progress/entities/progress-entry.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Project, BudgetItem, ProgressEntry]),
    AuthModule,
    ProjectAccessModule,
    BudgetModule
  ],
  controllers: [ProjectsController],
  providers: [
    ProjectsService,
    ProjectSyncService,
    AssignProjectResidentUseCase,
    RemoveProjectResidentUseCase,
    ProjectOverviewLookup,
    GetProjectOverviewsUseCase,
  ],
})
export class ProjectsModule {}
