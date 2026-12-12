import type * as SwaggerModule from '@nestjs/swagger';

import { exceptionSchema } from '@hireline/contracts/error';
import { HttpStatus } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  ApiErrorResponses,
  ApiUnexpectedError,
  ApiValidationError,
} from './api-error-responses.decorator';

const createMock = vi.hoisted(() => () => {
  const applied = vi.fn<() => void>();

  return { applied, decorator: vi.fn<(...args: unknown[]) => () => void>(() => applied) };
});

const mocks = vi.hoisted(() => ({
  apiBadGatewayResponse: createMock(),
  apiBadRequestResponse: createMock(),
  apiConflictResponse: createMock(),
  apiForbiddenResponse: createMock(),
  apiInternalServerErrorResponse: createMock(),
  apiNotFoundResponse: createMock(),
  apiUnauthorizedResponse: createMock(),
  apiUnprocessableEntityResponse: createMock(),
}));

vi.mock('@nestjs/swagger', async (importOriginal) => {
  const actual = await importOriginal<typeof SwaggerModule>();

  return {
    ...actual,
    ApiBadGatewayResponse: mocks.apiBadGatewayResponse.decorator,
    ApiBadRequestResponse: mocks.apiBadRequestResponse.decorator,
    ApiConflictResponse: mocks.apiConflictResponse.decorator,
    ApiForbiddenResponse: mocks.apiForbiddenResponse.decorator,
    ApiInternalServerErrorResponse: mocks.apiInternalServerErrorResponse.decorator,
    ApiNotFoundResponse: mocks.apiNotFoundResponse.decorator,
    ApiUnauthorizedResponse: mocks.apiUnauthorizedResponse.decorator,
    ApiUnprocessableEntityResponse: mocks.apiUnprocessableEntityResponse.decorator,
  };
});

const statusCases = [
  { decorator: mocks.apiBadRequestResponse, status: HttpStatus.BAD_REQUEST },
  { decorator: mocks.apiUnauthorizedResponse, status: HttpStatus.UNAUTHORIZED },
  { decorator: mocks.apiForbiddenResponse, status: HttpStatus.FORBIDDEN },
  { decorator: mocks.apiNotFoundResponse, status: HttpStatus.NOT_FOUND },
  { decorator: mocks.apiConflictResponse, status: HttpStatus.CONFLICT },
  { decorator: mocks.apiUnprocessableEntityResponse, status: HttpStatus.UNPROCESSABLE_ENTITY },
  { decorator: mocks.apiInternalServerErrorResponse, status: HttpStatus.INTERNAL_SERVER_ERROR },
  { decorator: mocks.apiBadGatewayResponse, status: HttpStatus.BAD_GATEWAY },
];

describe('apiErrorResponses', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  for (const { decorator, status } of statusCases) {
    it(`should map status ${status} to the correct swagger decorator`, () => {
      ApiErrorResponses({ [status]: 'description' });

      expect(decorator.decorator).toHaveBeenCalledWith({
        description: 'description',
        standardSchema: exceptionSchema,
      });
    });
  }

  it('should apply one decorator per error entry to the target', () => {
    class Target {
      run(): void {}
    }

    const composed = ApiErrorResponses({ 400: 'bad request', 404: 'not found' });

    composed(Target);

    expect(mocks.apiBadRequestResponse.decorator).toHaveBeenCalledTimes(1);
    expect(mocks.apiNotFoundResponse.decorator).toHaveBeenCalledTimes(1);
    expect(mocks.apiBadRequestResponse.applied).toHaveBeenCalledWith(Target);
    expect(mocks.apiNotFoundResponse.applied).toHaveBeenCalledWith(Target);
  });

  it('should accept numeric string keys', () => {
    ApiErrorResponses({ '409': 'conflict' });

    expect(mocks.apiConflictResponse.decorator).toHaveBeenCalledWith({
      description: 'conflict',
      standardSchema: exceptionSchema,
    });
  });

  describe('apiUnexpectedError', () => {
    it('should describe the internal server error', () => {
      ApiUnexpectedError();

      expect(mocks.apiInternalServerErrorResponse.decorator).toHaveBeenCalledWith({
        description: 'Unexpected server error',
        standardSchema: exceptionSchema,
      });
    });
  });

  describe('apiValidationError', () => {
    it('should use the default validation description', () => {
      ApiValidationError();

      expect(mocks.apiUnprocessableEntityResponse.decorator).toHaveBeenCalledWith({
        description: 'The request body failed validation',
        standardSchema: exceptionSchema,
      });
    });

    it('should forward a custom validation description', () => {
      ApiValidationError('custom validation');

      expect(mocks.apiUnprocessableEntityResponse.decorator).toHaveBeenCalledWith({
        description: 'custom validation',
        standardSchema: exceptionSchema,
      });
    });
  });
});
