import { Injectable } from '@nestjs/common';

import type { AvailableResidentResponse } from '../interfaces/available-resident-response.interface';
import { ResidentDirectoryLookup } from '../lookups/resident-directory.lookup';
import { toAvailableResidentResponse } from '../mappers/available-resident.mapper';

@Injectable()
export class ListAvailableResidentsUseCase {
  constructor(private readonly directory: ResidentDirectoryLookup) {}

  async execute(architectId: string): Promise<AvailableResidentResponse[]> {
    const residents = await this.directory.findAvailableCreatedBy(architectId);
    return residents.map(toAvailableResidentResponse);
  }
}
