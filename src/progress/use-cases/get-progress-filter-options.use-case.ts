import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import type { User } from '../../auth/entities/user.entity';
import { ValidRoles } from '../../auth/interfaces/valid-roles';
import { BudgetLookup } from '../../budget/lookups/budget.lookup';
import { ProgressEntry } from '../entities/progress-entry.entity';
import type { ProgressFilterOptionsResponse } from '../interfaces/progress-filter-options-response.interface';

interface AuthorRow {
  id: string;
  fullName: string;
}

@Injectable()
export class GetProgressFilterOptionsUseCase {
  constructor(
    @InjectRepository(ProgressEntry)
    private readonly progressRepository: Repository<ProgressEntry>,
    private readonly budgetLookup: BudgetLookup,
  ) {}

  async execute(projectId: string, user: User): Promise<ProgressFilterOptionsResponse> {
    const categories = await this.budgetLookup.findCategoryNames(projectId);
    const options: ProgressFilterOptionsResponse = {
      categories: categories.map(({ id, name }) => ({ id, name })),
      budgetItems: categories.flatMap((category) => category.items.map(({ id, description }) =>
        ({ id, categoryId: category.id, description }))),
    };
    if (!user.roles.includes(ValidRoles.architect)) return options;

    return { ...options, authors: await this.findAuthors(projectId) };
  }

  private findAuthors(projectId: string): Promise<AuthorRow[]> {
    return this.progressRepository.createQueryBuilder('entry')
      .innerJoin('entry.project', 'project')
      .innerJoin('entry.recordedBy', 'author')
      .select('author.id', 'id')
      .addSelect('author.fullName', 'fullName')
      .where('project.id = :projectId', { projectId })
      .andWhere('entry.isActive = true')
      .groupBy('author.id')
      .addGroupBy('author.fullName')
      .orderBy('author.fullName', 'ASC')
      .getRawMany<AuthorRow>();
  }
}
