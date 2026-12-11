import { Body, Controller, Delete, Param, Post } from '@nestjs/common';

import { Auth } from '../auth/decorators/auth.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';
import type { User } from '../auth/entities/user.entity';
import { MESSAGES } from '../common/constants/messages.constants';
import { ResponseMessage } from '../common/decorators/response-message.decorator';
import { RegisterPushDeviceDto } from './dto/register-push-device.dto';
import { PushDeviceService } from './push-device.service';

@Controller('notifications/devices')
@Auth()
export class NotificationsController {
  constructor(private readonly pushDeviceService: PushDeviceService) {}

  @Post()
  @ResponseMessage(MESSAGES.COMMON.CREATED)
  register(@GetUser() user: User, @Body() dto: RegisterPushDeviceDto): Promise<void> {
    return this.pushDeviceService.register(user.id, dto);
  }

  @Delete(':token')
  @ResponseMessage(MESSAGES.COMMON.DELETED)
  unregister(@GetUser() user: User, @Param('token') token: string): Promise<void> {
    return this.pushDeviceService.unregister(user.id, token);
  }
}
