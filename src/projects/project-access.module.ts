import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Project } from './entities/project.entity';
import { ProjectAccessGuard } from './guards/project-access.guard';
import { ProjectAccessLookup } from './lookups/project-access.lookup';

import { ProjectResidentLookup } from './lookups/project-resident.lookup';

@Module({
  imports: [TypeOrmModule.forFeature([Project])],
  providers: [ProjectAccessGuard, ProjectAccessLookup, ProjectResidentLookup],
  exports: [ProjectAccessGuard, ProjectAccessLookup, ProjectResidentLookup],
})
export class ProjectAccessModule {}
