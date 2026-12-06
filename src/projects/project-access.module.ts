import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Project } from './entities/project.entity';
import { ProjectAccessGuard } from './guards/project-access.guard';
import { ProjectAccessLookup } from './lookups/project-access.lookup';

@Module({
  imports: [TypeOrmModule.forFeature([Project])],
  providers: [ProjectAccessGuard, ProjectAccessLookup],
  exports: [ProjectAccessGuard, ProjectAccessLookup],
})
export class ProjectAccessModule {}
