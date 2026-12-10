import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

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

  isResidentOfArchitect(residentId: string, architectId: string): Promise<boolean> {
    return this.projectRepository.exists({
      where: { resident: { id: residentId }, contractor: { id: architectId }, isActive: true },
    });
  }
}
