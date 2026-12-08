import { Injectable } from '@nestjs/common';

import type { ProjectOverview } from '../interfaces/project-overview.interface';
import { ProjectOverviewLookup } from '../lookups/project-overview.lookup';
import { buildProjectOverviews } from '../utils/build-project-overviews';

@Injectable()
export class GetProjectOverviewsUseCase {
  constructor(private readonly overviewLookup: ProjectOverviewLookup) {}

  async execute(architectId: string): Promise<ProjectOverview[]> {
    const [projects, planned, executed, lastProgress] = await Promise.all([
      this.overviewLookup.findProjects(architectId),
      this.overviewLookup.findPlannedItems(architectId),
      this.overviewLookup.findExecutedItems(architectId),
      this.overviewLookup.findLastProgress(architectId),
    ]);
    return buildProjectOverviews(projects, { planned, executed, lastProgress });
  }
}
