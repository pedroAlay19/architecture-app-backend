import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { PushDevice } from './entities/push-device.entity';
import { NotificationsController } from './notifications.controller';
import { PushDeviceService } from './push-device.service';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([PushDevice])],
  controllers: [NotificationsController],
  providers: [PushDeviceService],
})
export class NotificationsModule {}
