import { Catch, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';

import { MESSAGES } from '../constants/messages.constants';
import type { ApiResponse } from '../interfaces/api-response.interface';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const status = exception instanceof HttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) this.logException(exception);

    const payload: ApiResponse<null> = { data: null, message: publicMessage(exception, status), status };
    response.status(status).json(payload);
  }

  private logException(exception: unknown) {
    const detail = exception instanceof Error && exception.cause instanceof Error
      ? exception.cause
      : exception;
    if (detail instanceof Error) {
      this.logger.error(detail.message, detail.stack);
    } else {
      this.logger.error(detail);
    }
  }
}

function publicMessage(exception: unknown, status: number): string {
  if (status >= HttpStatus.INTERNAL_SERVER_ERROR || !(exception instanceof HttpException)) {
    return MESSAGES.COMMON.INTERNAL_ERROR;
  }
  if (status === HttpStatus.FORBIDDEN) return MESSAGES.COMMON.FORBIDDEN;

  const response = exception.getResponse();
  const message = typeof response === 'string' ? response : (response as { message?: unknown }).message;
  if (status === HttpStatus.UNAUTHORIZED) {
    return message === MESSAGES.RULES.INVALID_CREDENTIALS ? message : MESSAGES.COMMON.UNAUTHORIZED;
  }
  if (typeof message === 'string') return message;
  if (Array.isArray(message)) return message.join('. ');
  return MESSAGES.COMMON.INVALID_REQUEST;
}
