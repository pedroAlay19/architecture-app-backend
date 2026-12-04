import { ConflictException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { MESSAGES } from '../common/constants/messages.constants';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Project, ProjectStatus } from './entities/project.entity';
import { MoreThan, Repository } from 'typeorm';
import { User } from '../auth/entities/user.entity';
import { BudgetService } from '../budget/budget.service';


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
      // Incluye borrados: su id sigue ocupado y un reintento del create no debe fallar.
      withDeleted: true,
    });
    if (!existing) return null;
    if (existing.contractor.id !== contractor.id) {
      throw new ConflictException(MESSAGES.PROJECTS.ID_CONFLICT);
    }
    return existing;
  }

  // Sin `since`: los proyectos vigentes. Con `since`: solo lo que cambió después de
  // esa fecha, incluidos los borrados (traen deletedAt) para que el cliente los quite.
  async findAll(contractor: User, status?: ProjectStatus, since?: Date) {
    return await this.projectRepository.find({
      where: {
        contractor: {id: contractor.id},
        ...(status && {status}),
        ...(since && {updatedAt: MoreThan(since)}),
      },
      withDeleted: !!since,
      order: {createdAt: 'DESC'}
    });
  }

  async update(project: Project, updateProjectDto: UpdateProjectDto) {
    const changes = Object.fromEntries(
      Object.entries(updateProjectDto).filter(([, value]) => value !== undefined),
    );
    Object.assign(project, changes);
    project.estimatedEndDate = this.calculateEstimatedEndDate(project.startDate, project.durationDays);

    return await this.projectRepository.save(project);
  }

  async remove(id: string, contractor: User) {
    const project = await this.projectRepository.findOne({
      where: { id, contractor: { id: contractor.id } },
      withDeleted: true,
    });
    if (!project) throw new NotFoundException(MESSAGES.PROJECTS.NOT_FOUND);

    // Ya estaba borrado: no se toca, para no mover su updatedAt.
    if (!project.deletedAt) await this.projectRepository.softDelete({ id });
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
