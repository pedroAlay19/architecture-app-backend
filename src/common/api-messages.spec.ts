import { ForbiddenException, InternalServerErrorException, Logger, UnauthorizedException } from '@nestjs/common';
import type { ArgumentsHost, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { firstValueFrom, of } from 'rxjs';

import { AllExceptionsFilter } from './filters/http-exception.filter';
import { ResponseInterceptor } from './interceptors/response.interceptor';

describe('API messages', () => {
  it('wraps a plain list and preserves paginated metadata', async () => {
    const context = {
      getType: () => 'http',
      getHandler: () => Object,
      getClass: () => Object,
      switchToHttp: () => ({ getResponse: () => ({ statusCode: 200 }) }),
    } as unknown as ExecutionContext;
    const interceptor = new ResponseInterceptor(new Reflector());
    const data = [{ id: 'project-id' }];
    const metadata = { total: 1, page: 1, limit: 10, totalPages: 1 };
    const base = { data, message: 'Operación realizada correctamente', status: 200 };

    await expect(firstValueFrom(interceptor.intercept(context, { handle: () => of(data) })))
      .resolves.toEqual(base);
    await expect(firstValueFrom(interceptor.intercept(context, { handle: () => of({ data, metadata }) })))
      .resolves.toEqual({ ...base, metadata });
  });

  it('keeps internal exception details in the server log', () => {
    const log = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const json = jest.fn();
    const host = {
      switchToHttp: () => ({ getResponse: () => ({ status: () => ({ json }) }) }),
    } as unknown as ArgumentsHost;

    try {
      new AllExceptionsFilter().catch(new InternalServerErrorException('internal diagnostic detail'), host);
      expect(json).toHaveBeenCalledWith({ data: null, message: 'Error interno del servidor', status: 500 });
      expect(log).toHaveBeenCalledWith('internal diagnostic detail', expect.any(String));
    } finally {
      log.mockRestore();
    }
  });

  it('sanitizes authentication errors while keeping a useful login error', () => {
    const json = jest.fn();
    const host = {
      switchToHttp: () => ({ getResponse: () => ({ status: () => ({ json }) }) }),
    } as unknown as ArgumentsHost;
    const filter = new AllExceptionsFilter();

    filter.catch(new UnauthorizedException('authentication diagnostic detail'), host);
    expect(json).toHaveBeenLastCalledWith({ data: null, message: 'Autenticación requerida', status: 401 });
    filter.catch(new UnauthorizedException('Credenciales incorrectas'), host);
    expect(json).toHaveBeenLastCalledWith({ data: null, message: 'Credenciales incorrectas', status: 401 });
    filter.catch(new ForbiddenException('authorization diagnostic detail'), host);
    expect(json).toHaveBeenLastCalledWith({
      data: null, message: 'No tienes permiso para realizar esta operación', status: 403,
    });
  });
});
