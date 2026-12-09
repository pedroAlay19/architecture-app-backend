import { ConflictException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { MESSAGES } from '../common/constants/messages.constants';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Project } from './entities/project.entity';
import { Repository } from 'typeorm';
import { User } from '../auth/entities/user.entity';
import { BudgetLookup } from '../budget/lookups/budget.lookup';
import { buildPagination } from '../common/utils/paginate.util';
import { isPgError, PG_ERROR } from '../common/utils/postgres-error.util';
import { PROJECT_LIST_ORDER } from './constants/project-list.constants';
import { buildProjectFilters } from './utils/build-project-filters';
import type { PaginatedResult } from '../common/interfaces/paginated-result.interface';
import type { FindProjectsQueryDto } from './dto/find-projects-query.dto';
import { ProgressLookup } from '../progress/lookups/progress.lookup';
import type { ProjectDetailResponse } from './interfaces/project-detail-response.interface';
import type { ProjectOverview } from './interfaces/project-overview.interface';
import { toProjectDetailResponse } from './mappers/project-detail.mapper';
import { buildProjectOverviews } from './utils/build-project-overviews';
import type { AssignedProject } from './interfaces/assigned-project.interface';

const ASSIGNED_PROJECT_FIELDS = {
  id: true,
  name: true,
  location: true,
  client: true,
  startDate: true,
  durationDays: true,
  estimatedEndDate: true,
  status: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,

    private readonly budgetLookup: BudgetLookup,
    private readonly progressLookup: ProgressLookup,
  ) {}

  async create(createProjectDto: CreateProjectDto, contractor: User) {
    const { id, startDate, durationDays, ...projectDetails } = createProjectDto;

    if (id) {
      const existing = await this.findOwnedById(id, contractor);
      if (existing) return { id: existing.id };
    }

    const estimatedEndDate = this.calculateEstimatedEndDate(startDate, durationDays);

    const project = this.projectRepository.create({
      ...(id && { id }),
      ...projectDetails,
      startDate,
      durationDays,
      estimatedEndDate,
      contractor,
    });

    try {
      const saved = await this.projectRepository.save(project);
      return { id: saved.id };
    } catch (error) {
      // Dos reintentos simultáneos con el mismo id: el segundo choca con la PK.
      if (id && isPgError(error, PG_ERROR.UNIQUE_VIOLATION)) {
        const existing = await this.findOwnedById(id, contractor);
        if (existing) return { id: existing.id };
      }
      throw new InternalServerErrorException(MESSAGES.COMMON.INTERNAL_ERROR, { cause: error });
    }
  }

  private async findOwnedById(id: string, contractor: User): Promise<Project | null> {
    const existing = await this.projectRepository.findOne({
      where: { id },
      relations: { contractor: true },
    });
    if (!existing) return null;
    if (existing.contractor.id !== contractor.id) {
      throw new ConflictException(MESSAGES.COMMON.ALREADY_EXISTS);
    }
    return existing;
  }

  async findAll(contractor: User, query: FindProjectsQueryDto): Promise<Project[] | PaginatedResult<Project>> {
    const where = buildProjectFilters(contractor.id, query);
    const order = PROJECT_LIST_ORDER;
    const { pagination } = query;

    if (!pagination) {
      return this.projectRepository.find({ where, order });
    }

    const { page, limit, skip } = pagination;
    const [data, total] = await this.projectRepository.findAndCount({
      where,
      order,
      skip,
      take: limit,
    });
    return { data, metadata: buildPagination(total, page, limit) };
  }

  findAssigned(resident: User): Promise<AssignedProject[]> {
    return this.projectRepository.find({
      select: ASSIGNED_PROJECT_FIELDS,
      where: { resident: { id: resident.id }, isActive: true },
      order: PROJECT_LIST_ORDER,
    });
  }

  async update(project: Project, updateProjectDto: UpdateProjectDto) {
    const changes = Object.fromEntries(Object.entries(updateProjectDto).filter(([, value]) => value !== undefined));
    return this.projectRepository.manager.transaction(async (manager) => {
      const activeProject = await manager.findOne(Project, {
        where: { id: project.id, isActive: true },
        lock: { mode: 'pessimistic_write' },
      });
      if (!activeProject) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);

      Object.assign(activeProject, changes);
      activeProject.estimatedEndDate = this.calculateEstimatedEndDate(
        activeProject.startDate,
        activeProject.durationDays,
      );
      return manager.save(activeProject);
    });
  }

  async remove(id: string, contractor: User) {
    const ownedProject = { id, contractor: { id: contractor.id } };
    const result = await this.projectRepository.update({ ...ownedProject, isActive: true }, { isActive: false });
    if (result.affected) return;
    if (!(await this.projectRepository.existsBy(ownedProject))) {
      throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);
    }
  }

  async findOne(project: Project): Promise<ProjectDetailResponse> {
    const [budget, withResident] = await Promise.all([
      this.budgetLookup.getTree(project.id),
      this.projectRepository.findOne({ where: { id: project.id }, relations: { resident: true } }),
    ]);
    return toProjectDetailResponse(project, withResident?.resident ?? null, budget);
  }

  // Avance y última actividad de todas las obras activas del arquitecto, sin una consulta por obra.
  async findOverviews(architectId: string): Promise<ProjectOverview[]> {
    const [projects, planned, executedByItem, lastProgressByProject] = await Promise.all([
      this.projectRepository.find({
        where: { contractor: { id: architectId }, isActive: true },
        relations: { resident: true },
      }),
      this.budgetLookup.findPlannedItemsByArchitect(architectId),
      this.progressLookup.sumExecutedByItemForArchitect(architectId),
      this.progressLookup.findLastProgressByProject(architectId),
    ]);
    return buildProjectOverviews(projects, { planned, executedByItem, lastProgressByProject });
  }

  private calculateEstimatedEndDate(startDate: string, durationDays: number): string {
    const date = new Date(`${startDate.slice(0, 10)}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + durationDays);
    return date.toISOString().split('T')[0];
  }
}
