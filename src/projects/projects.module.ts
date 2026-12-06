import { Module } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { ProjectsController } from './projects.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Project } from './entities/project.entity';
import { AuthModule } from '../auth/auth.module';
import { BudgetModule } from '../budget/budget.module';
import { ProjectAccessModule } from './project-access.module';
import { ProjectSyncClock } from './sync/project-sync-clock';
import { ProjectSyncService } from './services/project-sync.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Project]),
    AuthModule,
    ProjectAccessModule,
    BudgetModule
  ],
  controllers: [ProjectsController],
  providers: [ProjectsService, ProjectSyncService, ProjectSyncClock],
})
export class ProjectsModule {}
