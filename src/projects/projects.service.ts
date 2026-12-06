import { ConflictException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { MESSAGES } from '../common/constants/messages.constants';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Project } from './entities/project.entity';
import { Repository } from 'typeorm';
import { User } from '../auth/entities/user.entity';
import { BudgetService } from '../budget/budget.service';
import { DEFAULT_PAGE, DEFAULT_PAGE_LIMIT } from '../common/dto/pagination-query.dto';
import { buildPagination } from '../common/utils/paginate.util';
import { buildProjectFilters } from './utils/project-filters';
import type { PaginatedResult } from '../common/interfaces/paginated-result.interface';
import type { FindProjectsQueryDto } from './dto/find-projects-query.dto';


@Injectable()
export class ProjectsService {
  
  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,

    private readonly budgetService: BudgetService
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
      if (id && (error as { code?: string }).code === '23505') {
        const existing = await this.findOwnedById(id, contractor);
        if (existing) return { id: existing.id };
      }
      throw new InternalServerErrorException('Could not create the project');
    }
  }

  
  private async findOwnedById(id: string, contractor: User): Promise<Project | null> {
    const existing = await this.projectRepository.findOne({
      where: { id },
      relations: { contractor: true },
    });
    if (!existing) return null;
    if (existing.contractor.id !== contractor.id) {
      throw new ConflictException(MESSAGES.PROJECTS.ID_CONFLICT);
    }
    return existing;
  }

  async findAll(contractor: User, query: FindProjectsQueryDto): Promise<Project[] | PaginatedResult<Project>> {
    const where = buildProjectFilters(contractor.id, query);
    const order = { createdAt: 'DESC', id: 'DESC' } as const;

    if (query.page === undefined && query.limit === undefined) {
      return this.projectRepository.find({ where, order });
    }

    const page = query.page ?? DEFAULT_PAGE;
    const limit = query.limit ?? DEFAULT_PAGE_LIMIT;
    const [data, total] = await this.projectRepository.findAndCount({
      where, order, skip: (page - 1) * limit, take: limit,
    });
    return { data, metadata: buildPagination(total, page, limit) };
  }

  async update(project: Project, updateProjectDto: UpdateProjectDto) {
    const changes = Object.fromEntries(
      Object.entries(updateProjectDto).filter(([, value]) => value !== undefined),
    );
    return this.projectRepository.manager.transaction(async (manager) => {
      const activeProject = await manager.findOne(Project, {
        where: { id: project.id, isActive: true },
        lock: { mode: 'pessimistic_write' },
      });
      if (!activeProject) throw new NotFoundException(MESSAGES.PROJECTS.NOT_FOUND);

      Object.assign(activeProject, changes);
      activeProject.estimatedEndDate = this.calculateEstimatedEndDate(
        activeProject.startDate, activeProject.durationDays,
      );
      return manager.save(activeProject);
    });
  }

  async remove(id: string, contractor: User) {
    const ownedProject = { id, contractor: { id: contractor.id } };
    const result = await this.projectRepository.update({ ...ownedProject, isActive: true }, { isActive: false });
    if (result.affected) return;

    if (!await this.projectRepository.existsBy(ownedProject)) {
      throw new NotFoundException(MESSAGES.PROJECTS.NOT_FOUND);
    }
  }

  async findOne(project: Project) {
    const budget = await this.budgetService.getTree(project.id);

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
