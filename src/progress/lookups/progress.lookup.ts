import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import type { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { ProgressEntry } from '../entities/progress-entry.entity';

interface QuantityRow {
  budgetItemId: string;
  quantity: string;
}

interface LastProgressRow {
  key: string;
  lastProgressAt: Date;
}

// Lecturas agregadas de avances que necesitan otros módulos y el propio ProgressService.
@Injectable()
export class ProgressLookup {
  constructor(
    @InjectRepository(ProgressEntry)
    private readonly progressRepository: Repository<ProgressEntry>,
  ) {}

  async sumExecutedByItem(projectId: string, excludeProgressId?: string): Promise<Map<string, number>> {
    const builder = this.activeEntries()
      .innerJoin('entry.budgetItem', 'item')
      .select('item.id', 'budgetItemId')
      .addSelect('SUM(entry.quantity)', 'quantity')
      .andWhere('project.id = :projectId', { projectId })
      .groupBy('item.id');
    if (excludeProgressId) builder.andWhere('entry.id != :excludeProgressId', { excludeProgressId });

    return toQuantityMap(await builder.getRawMany<QuantityRow>());
  }

  // Todas las obras activas del arquitecto en una sola consulta.
  async sumExecutedByItemForArchitect(architectId: string): Promise<Map<string, number>> {
    const rows = await this.architectEntries(architectId)
      .innerJoin('entry.budgetItem', 'item')
      .select('item.id', 'budgetItemId')
      .addSelect('SUM(entry.quantity)', 'quantity')
      .groupBy('item.id')
      .getRawMany<QuantityRow>();
    return toQuantityMap(rows);
  }

  async findLastProgressByProject(architectId: string): Promise<Map<string, Date>> {
    const rows = await this.architectEntries(architectId)
      .select('project.id', 'key')
      .addSelect('MAX(entry.recordedAt)', 'lastProgressAt')
      .groupBy('project.id')
      .getRawMany<LastProgressRow>();
    return toDateMap(rows);
  }

  // Incluye obras desactivadas: la última actividad del residente no se pierde al cerrar una obra.
  async findLastProgressByResident(architectId: string): Promise<Map<string, Date>> {
    const rows = await this.activeEntries()
      .innerJoin('project.contractor', 'contractor')
      .innerJoin('entry.recordedBy', 'resident')
      .select('resident.id', 'key')
      .addSelect('MAX(entry.recordedAt)', 'lastProgressAt')
      .andWhere('contractor.id = :architectId', { architectId })
      .groupBy('resident.id')
      .getRawMany<LastProgressRow>();
    return toDateMap(rows);
  }

  // Solo avances en obras activas del arquitecto: un residente ajeno devuelve una lista vacía.
  findRecordedByResident(
    architectId: string,
    residentId: string,
    { skip, limit }: PaginationQueryDto,
  ): Promise<[ProgressEntry[], number]> {
    return this.progressRepository.findAndCount({
      where: {
        recordedBy: { id: residentId },
        project: { contractor: { id: architectId }, isActive: true },
        isActive: true,
      },
      relations: { project: true, budgetItem: true },
      order: { recordedAt: 'DESC' },
      skip,
      take: limit,
    });
  }

  private activeEntries() {
    return this.progressRepository
      .createQueryBuilder('entry')
      .innerJoin('entry.project', 'project')
      .where('entry.isActive = true');
  }

  private architectEntries(architectId: string) {
    return this.activeEntries()
      .innerJoin('project.contractor', 'contractor')
      .andWhere('contractor.id = :architectId', { architectId })
      .andWhere('project.isActive = true');
  }
}

function toQuantityMap(rows: QuantityRow[]): Map<string, number> {
  return new Map(rows.map((row) => [row.budgetItemId, Number(row.quantity)]));
}

function toDateMap(rows: LastProgressRow[]): Map<string, Date> {
  return new Map(rows.map((row) => [row.key, new Date(row.lastProgressAt)]));
}
