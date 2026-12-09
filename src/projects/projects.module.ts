import { Module } from '@nestjs/common';
import { ProgressModule } from '../progress/progress.module';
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

@Module({
  imports: [
    TypeOrmModule.forFeature([Project]),
    AuthModule,
    ProjectAccessModule,
    BudgetModule,
    ProgressModule,
  ],
  controllers: [ProjectsController],
  providers: [
    ProjectsService,
    ProjectSyncService,
    AssignProjectResidentUseCase,
    RemoveProjectResidentUseCase,
  ],
})
export class ProjectsModule {}
