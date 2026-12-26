import type { Exception, ExceptionDetail } from '@hireline/contracts/error';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { HttpAdapterHost } from '@nestjs/core';
import type { Response } from 'express';

import {
  Catch,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  Logger,
  PayloadTooLargeException,
} from '@nestjs/common';

@Catch()
export class AllExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(this.constructor.name);

  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;

    const ctx = host.switchToHttp();

    const error = this.getError(exception);
    const httpStatus = error.getStatus();
    const errorCode = this.extractErrorCode(error, httpStatus);

    const details = this.extractDetails(error);
    const retryAfter = this.extractRetryAfter(error);

    const responseBody: Exception = {
      errorCode,
      message: error.message,
      path: httpAdapter.getRequestUrl(ctx.getRequest()),
      statusCode: httpStatus,
      timestamp: new Date().toISOString(),
      ...(details.length && { details }),
      ...(retryAfter !== undefined && { retryAfter }),
    };

    if (retryAfter !== undefined)
      ctx.getResponse<Response>().setHeader('Retry-After', String(retryAfter));

    this.logger.log(responseBody);

    httpAdapter.reply(ctx.getResponse(), responseBody, httpStatus);
  }

  private extractDetails(error: HttpException): ExceptionDetail[] {
    const response = error.getResponse();
    const errors =
      typeof response === 'object' && response !== null && 'errors' in response
        ? response.errors
        : 'errors' in error
          ? (error as { errors?: unknown }).errors
          : undefined;

    return Array.isArray(errors) && this.isExceptionDetails(errors) ? errors : [];
  }

  private extractErrorCode(error: HttpException, httpStatus: number): string {
    if (typeof error === 'object') {
      const errorCode = (error as { errorCode?: unknown }).errorCode;

      if (typeof errorCode === 'string' && errorCode) return errorCode;
    }

    return httpStatus in HttpStatus ? HttpStatus[httpStatus] || 'UNKNOWN_ERROR' : 'UNKNOWN_ERROR';
  }

  private extractRetryAfter(error: HttpException): number | undefined {
    const response = error.getResponse();
    const retryAfter =
      typeof response === 'object' && response !== null && 'retryAfter' in response
        ? response.retryAfter
        : 'retryAfter' in error
          ? (error as { retryAfter?: unknown }).retryAfter
          : undefined;

    return typeof retryAfter === 'number' && Number.isInteger(retryAfter) && retryAfter >= 0
      ? retryAfter
      : undefined;
  }

  private getError(exception: unknown): HttpException {
    if (exception instanceof HttpException) return exception;
    if (exception instanceof Error && exception.message.includes('request entity too large'))
      return new PayloadTooLargeException();

    return new InternalServerErrorException();
  }

  private isExceptionDetails(errors: unknown[]): errors is ExceptionDetail[] {
    return errors.every(
      (error) =>
        error !== null &&
        typeof error === 'object' &&
        'path' in error &&
        typeof error.path === 'string' &&
        'message' in error &&
        typeof error.message === 'string',
    );
  }
}
