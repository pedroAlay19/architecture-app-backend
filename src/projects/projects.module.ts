import { Module } from '@nestjs/common';
import { ProgressModule } from '../progress/progress.module';
import { ProjectsService } from './projects.service';
import { ProjectResidentController } from './controllers/project-resident.controller';
import { ProjectsController } from './controllers/projects.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Project } from './entities/project.entity';
import { AuthModule } from '../auth/auth.module';
import { BudgetModule } from '../budget/budget.module';
import { ProjectAccessModule } from './project-access.module';
import { AssignProjectResidentUseCase } from './use-cases/assign-project-resident.use-case';
import { RemoveProjectResidentUseCase } from './use-cases/remove-project-resident.use-case';

@Module({
  imports: [TypeOrmModule.forFeature([Project]), AuthModule, ProjectAccessModule, BudgetModule, ProgressModule],
  controllers: [ProjectsController, ProjectResidentController],
  providers: [ProjectsService, AssignProjectResidentUseCase, RemoveProjectResidentUseCase],
})
export class ProjectsModule {}
