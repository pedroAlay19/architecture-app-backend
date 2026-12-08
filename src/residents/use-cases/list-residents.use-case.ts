import { Injectable } from '@nestjs/common';

import type { ResidentResponse } from '../interfaces/resident-response.interface';
import { ResidentDirectoryLookup } from '../lookups/resident-directory.lookup';
import { buildResidentDirectory } from '../utils/build-resident-directory';

@Injectable()
export class ListResidentsUseCase {
  constructor(private readonly directory: ResidentDirectoryLookup) {}

  async execute(architectId: string): Promise<ResidentResponse[]> {
    const [created, projects, lastProgress] = await Promise.all([
      this.directory.findCreatedBy(architectId),
      this.directory.findProjectsWithResident(architectId),
      this.directory.findLastProgressByResident(architectId),
    ]);
    return buildResidentDirectory(created, projects, lastProgress);
  }
}
