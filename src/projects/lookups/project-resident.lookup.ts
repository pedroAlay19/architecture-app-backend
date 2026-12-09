import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { Project } from '../entities/project.entity';

// Lecturas de la asignación obra-residente que necesita el módulo de residentes.
@Injectable()
export class ProjectResidentLookup {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
  ) {}

  findActiveWithResident(architectId: string): Promise<Project[]> {
    return this.projectRepository.find({
      where: { contractor: { id: architectId }, isActive: true },
      relations: { resident: true },
      order: { name: 'ASC' },
    });
  }

  // Residentes con alguna obra activa, de cualquier arquitecto.
  async findBusyResidentIds(residentIds: string[]): Promise<Set<string>> {
    if (residentIds.length === 0) return new Set();
    const projects = await this.projectRepository.find({
      where: { resident: { id: In(residentIds) }, isActive: true },
      relations: { resident: true },
      select: { id: true, resident: { id: true } },
    });
    return new Set(projects.flatMap((project) => (project.resident ? [project.resident.id] : [])));
  }

  isResidentOfArchitect(residentId: string, architectId: string): Promise<boolean> {
    return this.projectRepository.exists({
      where: { resident: { id: residentId }, contractor: { id: architectId }, isActive: true },
    });
  }
}
