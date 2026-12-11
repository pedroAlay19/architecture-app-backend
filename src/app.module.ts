import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { ProjectsModule } from './projects/projects.module';
import { BudgetModule } from './budget/budget.module';
import { CommonModule } from './common/common.module';
import { ProgressModule } from './progress/progress.module';
import { ResidentsModule } from './residents/residents.module';
import { NotificationsModule } from './notifications/notifications.module';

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
      synchronize: true, // No en produccion!
    }),
    AuthModule,
    ProjectsModule,
    BudgetModule,
    ProgressModule,
    ResidentsModule,
    NotificationsModule,
    CommonModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
