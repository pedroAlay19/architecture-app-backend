import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Repository } from 'typeorm';

import type { Project } from '../entities/project.entity';
import { ProjectAccessLookup } from '../lookups/project-access.lookup';
import { ProjectAccessGuard } from './project-access.guard';

const projectId = 'f784be86-55b2-4760-b574-a49591c06201';
const userId = 'contractor-id';

function setup({ authenticated = true } = {}) {
  const request = {
    params: { projectId },
    user: authenticated ? { id: userId } : undefined,
    project: undefined,
  };
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => setup,
    getClass: () => ProjectAccessGuard,
  } as unknown as ExecutionContext;
  const repository = { findOne: jest.fn() };
  const lookup = new ProjectAccessLookup(repository as unknown as Repository<Project>);
  return { request, context, repository, guard: new ProjectAccessGuard(lookup, new Reflector()) };
}

describe('ProjectAccessGuard', () => {
  it('attaches the active owned project to the request', async () => {
    const { guard, context, request, repository } = setup();
    const project = { id: projectId };
    repository.findOne.mockResolvedValue(project);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(repository.findOne).toHaveBeenCalledWith({
      where: { id: projectId, contractor: { id: userId }, isActive: true },
    });
    expect(request.project).toBe(project);
  });

  it('rejects a missing, foreign or inactive project without attaching it', async () => {
    const { guard, context, request, repository } = setup();
    repository.findOne.mockResolvedValue(null);

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(NotFoundException);
    expect(request.project).toBeUndefined();
  });

  it('requires authentication before looking up a project', async () => {
    const { guard, context, repository } = setup({ authenticated: false });

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(repository.findOne).not.toHaveBeenCalled();
  });
});
