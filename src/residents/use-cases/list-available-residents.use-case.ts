import { Injectable } from '@nestjs/common';

import type { ResidentContactResponse } from '../interfaces/resident-contact-response.interface';
import { ResidentDirectoryLookup } from '../lookups/resident-directory.lookup';
import { toResidentContactResponse } from '../mappers/resident-contact.mapper';

@Injectable()
export class ListAvailableResidentsUseCase {
  constructor(private readonly directory: ResidentDirectoryLookup) {}

  async execute(architectId: string): Promise<ResidentContactResponse[]> {
    const residents = await this.directory.findAvailableCreatedBy(architectId);
    return residents.map(toResidentContactResponse);
  }
}
