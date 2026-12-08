import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { BudgetItem } from '../../budget/entities/budget-item.entity';
import { ProgressEntry } from '../../progress/entities/progress-entry.entity';
import { Project } from '../entities/project.entity';

export interface PlannedItemRow {
  projectId: string;
  budgetItemId: string;
  plannedQuantity: string;
}

export interface ExecutedItemRow {
  budgetItemId: string;
  executedQuantity: string;
}

export interface LastProgressRow {
  projectId: string;
  lastProgressAt: Date;
}

// Consultas agregadas para todas las obras del arquitecto a la vez, sin una consulta por obra.
@Injectable()
export class ProjectOverviewLookup {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(BudgetItem)
    private readonly budgetItemRepository: Repository<BudgetItem>,
    @InjectRepository(ProgressEntry)
    private readonly progressRepository: Repository<ProgressEntry>,
  ) {}

  findProjects(architectId: string): Promise<Project[]> {
    return this.projectRepository.find({
      where: { contractor: { id: architectId }, isActive: true },
      relations: { resident: true },
    });
  }

  findPlannedItems(architectId: string): Promise<PlannedItemRow[]> {
    return this.budgetItemRepository.createQueryBuilder('item')
      .innerJoin('item.category', 'category')
      .innerJoin('category.project', 'project')
      .innerJoin('project.contractor', 'contractor')
      .select('project.id', 'projectId')
      .addSelect('item.id', 'budgetItemId')
      .addSelect('item.quantity', 'plannedQuantity')
      .where('contractor.id = :architectId', { architectId })
      .andWhere('project.isActive = true')
      .getRawMany<PlannedItemRow>();
  }

  findExecutedItems(architectId: string): Promise<ExecutedItemRow[]> {
    return this.activeEntries(architectId)
      .innerJoin('entry.budgetItem', 'item')
      .select('item.id', 'budgetItemId')
      .addSelect('SUM(entry.quantity)', 'executedQuantity')
      .groupBy('item.id')
      .getRawMany<ExecutedItemRow>();
  }

  findLastProgress(architectId: string): Promise<LastProgressRow[]> {
    return this.activeEntries(architectId)
      .select('project.id', 'projectId')
      .addSelect('MAX(entry.recordedAt)', 'lastProgressAt')
      .groupBy('project.id')
      .getRawMany<LastProgressRow>();
  }

  private activeEntries(architectId: string) {
    return this.progressRepository.createQueryBuilder('entry')
      .innerJoin('entry.project', 'project')
      .innerJoin('project.contractor', 'contractor')
      .where('contractor.id = :architectId', { architectId })
      .andWhere('project.isActive = true')
      .andWhere('entry.isActive = true');
  }
}
