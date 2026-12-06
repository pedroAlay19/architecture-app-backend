import { ConflictException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { MESSAGES } from '../common/constants/messages.constants';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Project } from './entities/project.entity';
import { Between, Repository } from 'typeorm';
import { User } from '../auth/entities/user.entity';
import { BudgetLookup } from '../budget/lookups/budget.lookup';
import { buildPagination } from '../common/utils/paginate.util';
import { assertSyncFilters, buildProjectFilters } from './utils/build-project-filters';
import { ProjectSyncClock } from './sync/project-sync-clock';
import type { PaginatedResult } from '../common/interfaces/paginated-result.interface';
import type { FindProjectsQueryDto } from './dto/find-projects-query.dto';
import type { ProjectSyncBatch } from './interfaces/project-sync-batch.interface';

const PROJECT_ORDER = { createdAt: 'DESC', id: 'DESC' } as const;

@Injectable()
export class ProjectsService {
  
  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,

    private readonly budgetLookup: BudgetLookup,
    private readonly syncClock: ProjectSyncClock,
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
      const saved = await this.syncClock.run(contractor.id, (manager, checkpoint) => {
        project.updatedAt = checkpoint;
        return manager.save(project);
      });
      return { id: saved.id };
    } catch (error) {
      // Dos reintentos simultáneos con el mismo id: el segundo choca con la PK.
      if (id && (error as { code?: string }).code === '23505') {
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
    const order = PROJECT_ORDER;
    const { pagination } = query;

    if (!pagination) {
      return this.projectRepository.find({ where, order });
    }

    const { page, limit, skip } = pagination;
    const [data, total] = await this.projectRepository.findAndCount({
      where, order, skip, take: limit,
    });
    return { data, metadata: buildPagination(total, page, limit) };
  }

  async syncList(contractorId: string, query: FindProjectsQueryDto): Promise<ProjectSyncBatch> {
    assertSyncFilters(query);
    const since = query.since ? new Date(query.since) : undefined;

    return this.syncClock.run(contractorId, async (manager, nextSince) => {
      const contractor = { id: contractorId };
      const isDelta = since !== undefined && since <= nextSince;
      const where = isDelta
        ? { contractor, updatedAt: Between(since, nextSince) }
        : { contractor, isActive: true };
      const projects = await manager.find(Project, { where, order: PROJECT_ORDER });
      return { projects, nextSince, mode: isDelta ? 'delta' : 'full' };
    });
  }

  async update(project: Project, updateProjectDto: UpdateProjectDto, contractorId: string) {
    const changes = Object.fromEntries(
      Object.entries(updateProjectDto).filter(([, value]) => value !== undefined),
    );
    return this.syncClock.run(contractorId, async (manager, checkpoint) => {
      const activeProject = await manager.findOne(Project, {
        where: { id: project.id, isActive: true },
        lock: { mode: 'pessimistic_write' },
      });
      if (!activeProject) throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);

      Object.assign(activeProject, changes);
      activeProject.estimatedEndDate = this.calculateEstimatedEndDate(
        activeProject.startDate, activeProject.durationDays,
      );
      activeProject.updatedAt = checkpoint;
      return manager.save(activeProject);
    });
  }

  async remove(id: string, contractor: User) {
    const ownedProject = { id, contractor: { id: contractor.id } };
    return this.syncClock.run(contractor.id, async (manager, checkpoint) => {
      const result = await manager.update(
        Project,
        { ...ownedProject, isActive: true },
        { isActive: false, updatedAt: checkpoint },
      );
      if (result.affected) return;
      if (!await manager.existsBy(Project, ownedProject)) {
        throw new NotFoundException(MESSAGES.COMMON.NOT_FOUND);
      }
    });
  }

  async findOne(project: Project) {
    const budget = await this.budgetLookup.getTree(project.id);

    return {
      ...project,
      budget: { ...budget, hasBudget: budget.categories.length > 0 },
    };
  }
  
  private calculateEstimatedEndDate(startDate: string, durationDays: number): string {
    const date = new Date(`${startDate.slice(0, 10)}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + durationDays);
    return date.toISOString().split('T')[0];
  }
}
