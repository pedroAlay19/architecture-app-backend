import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { RegisterPushDeviceDto } from './dto/register-push-device.dto';
import { PushDevice } from './entities/push-device.entity';

@Injectable()
export class PushDeviceService {
  constructor(
    @InjectRepository(PushDevice)
    private readonly pushDeviceRepository: Repository<PushDevice>,
  ) {}

  async register(userId: string, dto: RegisterPushDeviceDto): Promise<void> {
    await this.pushDeviceRepository.upsert(
      { token: dto.token, platform: dto.platform, user: { id: userId }, isActive: true },
      { conflictPaths: ['token'] },
    );
  }

  async unregister(userId: string, token: string): Promise<void> {
    await this.pushDeviceRepository.update({ token, user: { id: userId } }, { isActive: false });
  }
}
