import { Injectable, NotFoundException } from '@nestjs/common';

import { UserLookup } from '../auth/lookups/user.lookup';
import { MESSAGES } from '../common/constants/messages.constants';
import type { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import type { PaginatedResult } from '../common/interfaces/paginated-result.interface';
import { buildPagination } from '../common/utils/paginate.util';
import { ProgressLookup } from '../progress/lookups/progress.lookup';
import { ProjectResidentLookup } from '../projects/lookups/project-resident.lookup';
import type { ResidentContactResponse } from './interfaces/resident-contact-response.interface';
import type { ResidentActivityResponse, ResidentResponse } from './interfaces/resident-response.interface';
import { toResidentActivityResponse } from './mappers/resident-activity.mapper';
import { toResidentContactResponse } from './mappers/resident-contact.mapper';
import { buildResidentDirectory } from './utils/build-resident-directory';

@Injectable()
export class ResidentsService {
  constructor(
    private readonly userLookup: UserLookup,
    private readonly projectResidentLookup: ProjectResidentLookup,
    private readonly progressLookup: ProgressLookup,
  ) {}

  async findAll(architectId: string): Promise<ResidentResponse[]> {
    const [created, projects, lastProgress] = await Promise.all([
      this.userLookup.findResidentsCreatedBy(architectId),
      this.projectResidentLookup.findActiveWithResident(architectId),
      this.progressLookup.findLastProgressByResident(architectId),
    ]);
    return buildResidentDirectory(created, projects, lastProgress);
  }

  // Disponible: residente propio sin ninguna obra activa asignada, de cualquier arquitecto.
  async findAvailable(architectId: string): Promise<ResidentContactResponse[]> {
    const residents = await this.userLookup.findResidentsCreatedBy(architectId);
    const busy = await this.projectResidentLookup.findBusyResidentIds(residents.map((resident) => resident.id));
    return residents.filter((resident) => !busy.has(resident.id)).map(toResidentContactResponse);
  }

  // Mismo alcance que el directorio: residentes creados por el arquitecto o asignados a sus obras activas.
  async findOne(architectId: string, residentId: string): Promise<ResidentContactResponse> {
    const resident = await this.userLookup.findActiveResident(residentId);
    const visible =
      resident &&
      (resident.createdBy?.id === architectId ||
        (await this.projectResidentLookup.isResidentOfArchitect(residentId, architectId)));
    if (!resident || !visible) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);
    return toResidentContactResponse(resident);
  }

  async findActivity(
    architectId: string,
    residentId: string,
    query: PaginationQueryDto,
  ): Promise<PaginatedResult<ResidentActivityResponse>> {
    const [entries, total] = await this.progressLookup.findRecordedByResident(architectId, residentId, query);
    return { data: entries.map(toResidentActivityResponse), metadata: buildPagination(total, query.page, query.limit) };
  }
}
