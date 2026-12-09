import { Injectable } from '@nestjs/common';

import { AuthService } from '../../auth/auth.service';
import { ValidRoles } from '../../auth/interfaces/valid-roles';
import { CreateResidentDto } from '../dto/create-resident.dto';
import type { ResidentResponse } from '../interfaces/resident-response.interface';

@Injectable()
export class CreateResidentUseCase {
  constructor(private readonly authService: AuthService) {}

  // El residente queda ligado al arquitecto que lo crea y empieza sin obras.
  async execute(architectId: string, dto: CreateResidentDto): Promise<ResidentResponse> {
    const resident = await this.authService.createAccount({
      email: dto.email,
      fullName: dto.fullName,
      password: dto.password,
      role: ValidRoles.resident,
      createdById: architectId,
    });
    return { id: resident.id, fullName: resident.fullName, email: resident.email, projects: [], lastProgressAt: null };
  }
}
