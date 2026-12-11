import { IsEnum, IsString, Matches } from 'class-validator';

import { MESSAGES } from '../../common/constants/messages.constants';
import { PushPlatform } from '../enums/push-platform.enum';

export class RegisterPushDeviceDto {
  @IsString({ message: MESSAGES.RULES.INVALID_PUSH_TOKEN })
  @Matches(/^Expo(nent)?PushToken\[.+\]$/, { message: MESSAGES.RULES.INVALID_PUSH_TOKEN })
  token: string;

  @IsEnum(PushPlatform, { message: MESSAGES.RULES.INVALID_PUSH_PLATFORM })
  platform: PushPlatform;
}
