import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { ProjectsModule } from './projects/projects.module';
import { BudgetModule } from './budget/budget.module';
import { CommonModule } from './common/common.module';
import { ProgressModule } from './progress/progress.module';
import { ResidentsModule } from './residents/residents.module';
import { AddUserCreatedBy1796900000000 } from './residents/migrations/1796900000000-add-user-created-by';
import { UseProjectActivity1796515200000 } from './projects/migrations/1796515200000-use-project-activity';
import { AddProjectSyncClock1796587200000 } from './projects/migrations/1796587200000-add-project-sync-clock';
import { DropProjectSyncClock1796673600000 } from './projects/migrations/1796673600000-drop-project-sync-clock';
import { CreateProgressEntries1796700000000 } from './progress/migrations/1796700000000-create-progress-entries';
import { RequireProgressLocation1796800000000 } from './progress/migrations/1796800000000-require-progress-location';
import { AddProjectResident1796790000000 } from './projects/migrations/1796790000000-add-project-resident';
import { RestrictProgressBudgetItemDelete1796786400000 } from './progress/migrations/1796786400000-restrict-progress-budget-item-delete';

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST,
      port: +process.env.DB_PORT!,
      database: process.env.DB_NAME,
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      autoLoadEntities: true,
      migrations: [
        UseProjectActivity1796515200000,
        AddProjectSyncClock1796587200000,
        DropProjectSyncClock1796673600000,
        CreateProgressEntries1796700000000,
        RestrictProgressBudgetItemDelete1796786400000,
        AddProjectResident1796790000000,
        RequireProgressLocation1796800000000,
        AddUserCreatedBy1796900000000,
      ],
      migrationsRun: true,
      synchronize: true, // No en produccion!
    }),
    AuthModule,
    ProjectsModule,
    BudgetModule,
    ProgressModule,
    ResidentsModule,
    CommonModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
