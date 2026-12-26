import 'reflect-metadata';
import type { Exception } from '@hireline/contracts/error';
import type { ArgumentsHost } from '@nestjs/common';
import type { HttpAdapterHost } from '@nestjs/core';
import type { Mock } from 'vitest';

import { CooldownException } from '@exception/cooldown.exception';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { CATCH_WATERMARK, FILTER_CATCH_EXCEPTIONS } from '@nestjs/common/constants';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AllExceptionFilter } from './all-exception.filter';

const NOW = new Date('2026-11-02T18:30:00.000Z');
const NOW_ISO = NOW.toISOString();
const PATH = '/auth/sign-up';

const INTERNAL_SERVER_ERROR_BODY = {
  errorCode: 'INTERNAL_SERVER_ERROR',
  message: 'Internal Server Error',
  path: PATH,
  statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
  timestamp: NOW_ISO,
} as const;

type HttpAdapterStub = {
  getRequestUrl: Mock<(request: unknown) => string>;
  reply: Mock<(response: unknown, body: Exception, status: number) => void>;
};

type CatchException = (exception: unknown, host: ArgumentsHost) => void;

const createHttpAdapter = (path: string): HttpAdapterStub => ({
  getRequestUrl: vi.fn<(request: unknown) => string>(() => path),
  reply: vi.fn<(response: unknown, body: Exception, status: number) => void>(),
});

const createHost = (request: unknown, response: unknown): ArgumentsHost =>
  ({
    switchToHttp: () => ({ getRequest: () => request, getResponse: () => response }),
  }) as unknown as ArgumentsHost;

const createFilter = (httpAdapter: HttpAdapterStub): AllExceptionFilter =>
  new AllExceptionFilter({ httpAdapter } as unknown as HttpAdapterHost);

const getResponseBody = (httpAdapter: HttpAdapterStub): Exception => {
  const body = httpAdapter.reply.mock.calls.at(0)?.[1];

  if (!body) throw new Error('the filter did not reply');

  return body;
};

const createValidationException = (errors: unknown): BadRequestException =>
  new BadRequestException({ errors, message: 'Validation failed' });

const catchWithErrors = (
  catchException: CatchException,
  host: ArgumentsHost,
  errors: unknown,
): void => {
  catchException(createValidationException(errors), host);
};

const spyOnLog = () => vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);

type LogSpy = ReturnType<typeof spyOnLog>;

describe('AllExceptionFilter', () => {
  let httpAdapter: HttpAdapterStub;
  let request: { url: string };
  let response: { sent: boolean };
  let filter: AllExceptionFilter;
  let host: ArgumentsHost;
  let logSpy: LogSpy;
  let catchException: CatchException;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);

    logSpy = spyOnLog();

    request = { url: PATH };
    response = { sent: false };
    httpAdapter = createHttpAdapter(request.url);
    filter = createFilter(httpAdapter);
    host = createHost(request, response);
    catchException = filter.catch.bind(filter);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('catch', () => {
    it('should build the response body from an http exception', () => {
      catchException(new ConflictException('Account already exists'), host);

      const body = getResponseBody(httpAdapter);

      expect(body).toEqual({
        errorCode: 'CONFLICT',
        message: 'Account already exists',
        path: PATH,
        statusCode: HttpStatus.CONFLICT,
        timestamp: NOW_ISO,
      });
      expect(body).not.toHaveProperty('details');
      expect(httpAdapter.getRequestUrl).toHaveBeenCalledWith(request);
      expect(httpAdapter.reply).toHaveBeenCalledWith(response, body, HttpStatus.CONFLICT);
      expect(logSpy).toHaveBeenCalledWith(body);
    });

    it('should map a request entity too large error to a payload too large response', () => {
      catchException(new Error('request entity too large'), host);

      const body = getResponseBody(httpAdapter);

      expect(body).toEqual({
        errorCode: 'PAYLOAD_TOO_LARGE',
        message: 'Payload Too Large',
        path: PATH,
        statusCode: HttpStatus.PAYLOAD_TOO_LARGE,
        timestamp: NOW_ISO,
      });
      expect(httpAdapter.reply).toHaveBeenCalledWith(response, body, HttpStatus.PAYLOAD_TOO_LARGE);
    });

    it('should not match the request entity too large message in another case', () => {
      catchException(new Error('Request Entity Too Large'), host);

      expect(getResponseBody(httpAdapter)).toEqual(INTERNAL_SERVER_ERROR_BODY);
    });

    it('should map an unrelated error to an internal server error', () => {
      catchException(new Error('database is down'), host);

      const body = getResponseBody(httpAdapter);

      expect(body).toEqual(INTERNAL_SERVER_ERROR_BODY);
      expect(httpAdapter.reply).toHaveBeenCalledWith(
        response,
        body,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    });

    it('should map a thrown string to an internal server error', () => {
      catchException('failure', host);

      const body = getResponseBody(httpAdapter);

      expect(body).toEqual(INTERNAL_SERVER_ERROR_BODY);
      expect(httpAdapter.reply).toHaveBeenCalledWith(
        response,
        body,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    });

    it('should map a thrown object to an internal server error', () => {
      catchException({ message: 'failure' }, host);

      const body = getResponseBody(httpAdapter);

      expect(body).toEqual(INTERNAL_SERVER_ERROR_BODY);
      expect(httpAdapter.reply).toHaveBeenCalledWith(
        response,
        body,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    });

    it('should map undefined to an internal server error', () => {
      catchException(undefined, host);

      const body = getResponseBody(httpAdapter);

      expect(body).toEqual(INTERNAL_SERVER_ERROR_BODY);
      expect(httpAdapter.reply).toHaveBeenCalledWith(
        response,
        body,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    });
  });

  describe('errorCode', () => {
    it('should prefer an error code declared on the exception', () => {
      const exception = Object.assign(new BadRequestException('bad request'), {
        errorCode: 'CUSTOM_CODE',
      });

      catchException(exception, host);

      const body = getResponseBody(httpAdapter);

      expect(body.errorCode).toBe('CUSTOM_CODE');
      expect(body.statusCode).toBe(HttpStatus.BAD_REQUEST);
    });

    it('should fall back to the status name when the declared error code is undefined', () => {
      const exception = Object.assign(new BadRequestException('bad request'), {
        errorCode: undefined,
      });

      catchException(exception, host);

      expect(getResponseBody(httpAdapter).errorCode).toBe('BAD_REQUEST');
    });

    it('should fall back to the status name when the declared error code is null', () => {
      const exception = Object.assign(new BadRequestException('bad request'), {
        errorCode: null,
      });

      catchException(exception, host);

      expect(getResponseBody(httpAdapter).errorCode).toBe('BAD_REQUEST');
    });

    it('should fall back to the status name when the declared error code is not a string', () => {
      const exception = Object.assign(new BadRequestException('bad request'), {
        errorCode: 123,
      });

      catchException(exception, host);

      expect(getResponseBody(httpAdapter).errorCode).toBe('BAD_REQUEST');
    });

    it('should fall back to the status name when the declared error code is empty', () => {
      const exception = Object.assign(new BadRequestException('bad request'), {
        errorCode: '',
      });

      catchException(exception, host);

      expect(getResponseBody(httpAdapter).errorCode).toBe('BAD_REQUEST');
    });

    it('should derive the error code from a bad request status', () => {
      catchException(new BadRequestException('bad request'), host);

      const body = getResponseBody(httpAdapter);

      expect(body.errorCode).toBe('BAD_REQUEST');
      expect(body.statusCode).toBe(HttpStatus.BAD_REQUEST);
    });

    it('should derive the error code from an unauthorized status', () => {
      catchException(new UnauthorizedException('unauthorized'), host);

      const body = getResponseBody(httpAdapter);

      expect(body.errorCode).toBe('UNAUTHORIZED');
      expect(body.statusCode).toBe(HttpStatus.UNAUTHORIZED);
    });

    it('should fall back to unknown for a status without a name', () => {
      catchException(new HttpException('failure', 599), host);

      const body = getResponseBody(httpAdapter);

      expect(body.errorCode).toBe('UNKNOWN_ERROR');
      expect(body.statusCode).toBe(599);
    });
  });

  describe('details', () => {
    const details = [{ message: 'Invalid email', path: 'email' }];

    it('should include valid exception details from the exception payload', () => {
      catchWithErrors(catchException, host, details);

      const body = getResponseBody(httpAdapter);

      expect(body).toEqual({
        details,
        errorCode: 'BAD_REQUEST',
        message: 'Validation failed',
        path: PATH,
        statusCode: HttpStatus.BAD_REQUEST,
        timestamp: NOW_ISO,
      });
      expect(httpAdapter.reply).toHaveBeenCalledWith(response, body, HttpStatus.BAD_REQUEST);
    });

    it('should include details declared on the exception instance when the payload has none', () => {
      const exception = Object.assign(new BadRequestException('Validation failed'), {
        errors: details,
      });

      catchException(exception, host);

      const body = getResponseBody(httpAdapter);

      expect(body).toEqual({
        details,
        errorCode: 'BAD_REQUEST',
        message: 'Validation failed',
        path: PATH,
        statusCode: HttpStatus.BAD_REQUEST,
        timestamp: NOW_ISO,
      });
    });

    it('should prefer payload details over details declared on the exception instance', () => {
      const payloadDetails = [{ message: 'Invalid email', path: 'email' }];
      const instanceDetails = [{ message: 'Invalid password', path: 'password' }];
      const exception = Object.assign(createValidationException(payloadDetails), {
        errors: instanceDetails,
      });

      catchException(exception, host);

      expect(getResponseBody(httpAdapter).details).toEqual(payloadDetails);
    });

    it('should omit details when the errors array is empty', () => {
      catchWithErrors(catchException, host, []);

      expect(getResponseBody(httpAdapter)).not.toHaveProperty('details');
    });

    it('should omit details when an entry is malformed', () => {
      const malformed: unknown[] = [
        [null],
        [{ message: 'Invalid email' }],
        [{ path: 'email' }],
        [{ message: 42, path: 'email' }],
        [{ message: 'Invalid email', path: 42 }],
        [{ message: 'Invalid email', path: 'email' }, 'invalid'],
      ];

      for (const errors of malformed) {
        httpAdapter.reply.mockClear();

        catchWithErrors(catchException, host, errors);

        expect(getResponseBody(httpAdapter)).not.toHaveProperty('details');
      }
    });

    it('should omit details when errors is not an array', () => {
      catchWithErrors(catchException, host, 'not an array');

      expect(getResponseBody(httpAdapter)).not.toHaveProperty('details');
    });

    it('should omit details when the exception response is a string', () => {
      catchException(new BadRequestException('plain message'), host);

      expect(getResponseBody(httpAdapter)).not.toHaveProperty('details');
    });
  });

  describe('retryAfter', () => {
    it('should carry retryAfter from a cooldown exception into the body and header', () => {
      const setHeader = vi.fn<(name: string, value: string) => void>();
      const cooldownResponse = { sent: false, setHeader };

      catchException(new CooldownException(42), createHost(request, cooldownResponse));

      const body = getResponseBody(httpAdapter);

      expect(body).toEqual({
        errorCode: 'TOO_MANY_REQUESTS',
        message: 'Please wait before trying again',
        path: PATH,
        retryAfter: 42,
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        timestamp: NOW_ISO,
      });
      expect(setHeader).toHaveBeenCalledWith('Retry-After', '42');
    });

    it('should carry retryAfter 0 from a cooldown exception into the body and header', () => {
      const setHeader = vi.fn<(name: string, value: string) => void>();
      const cooldownResponse = { sent: false, setHeader };

      catchException(new CooldownException(0), createHost(request, cooldownResponse));

      const body = getResponseBody(httpAdapter);

      expect(body).toEqual({
        errorCode: 'TOO_MANY_REQUESTS',
        message: 'Please wait before trying again',
        path: PATH,
        retryAfter: 0,
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        timestamp: NOW_ISO,
      });
      expect(setHeader).toHaveBeenCalledWith('Retry-After', '0');
    });

    it('should omit retryAfter when the exception does not declare a valid one', () => {
      catchException(new BadRequestException({ message: 'bad', retryAfter: -1 }), host);

      const body = getResponseBody(httpAdapter);

      expect(body).not.toHaveProperty('retryAfter');
    });

    it('should read retryAfter declared on the exception instance when the payload has none', () => {
      const exception = Object.assign(new BadRequestException('bad'), { retryAfter: 7 });
      const withHeader = { sent: false, setHeader: vi.fn<(name: string, value: string) => void>() };

      catchException(exception, createHost(request, withHeader));

      expect(getResponseBody(httpAdapter).retryAfter).toBe(7);
    });

    it('should omit retryAfter when it is not a whole number', () => {
      catchException(new BadRequestException({ message: 'bad', retryAfter: 1.5 }), host);

      expect(getResponseBody(httpAdapter)).not.toHaveProperty('retryAfter');
    });
  });

  describe('metadata', () => {
    it('should be registered as a catch all exception filter', () => {
      const isCatchAll: boolean | undefined = Reflect.getMetadata(
        CATCH_WATERMARK,
        AllExceptionFilter,
      );
      const filters: unknown[] | undefined = Reflect.getMetadata(
        FILTER_CATCH_EXCEPTIONS,
        AllExceptionFilter,
      );

      expect(isCatchAll).toBe(true);
      expect(filters).toEqual([]);
    });
  });
});
