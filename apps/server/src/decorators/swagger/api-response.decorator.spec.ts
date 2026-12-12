import type * as CommonModule from '@nestjs/common';
import type * as SwaggerModule from '@nestjs/swagger';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiResponses } from './api-response.decorator';

const createMock = vi.hoisted(() => () => {
  const applied = vi.fn<() => void>();

  return { applied, decorator: vi.fn<(...args: unknown[]) => () => void>(() => applied) };
});

const mocks = vi.hoisted(() => ({
  apiCreatedResponse: createMock(),
  apiOkResponse: createMock(),
  serializeOptions: createMock(),
}));

vi.mock('@nestjs/common', async (importOriginal) => {
  const actual = await importOriginal<typeof CommonModule>();

  return {
    ...actual,
    SerializeOptions: mocks.serializeOptions.decorator,
  };
});

vi.mock('@nestjs/swagger', async (importOriginal) => {
  const actual = await importOriginal<typeof SwaggerModule>();

  return {
    ...actual,
    ApiCreatedResponse: mocks.apiCreatedResponse.decorator,
    ApiOkResponse: mocks.apiOkResponse.decorator,
  };
});

const schema = {
  kind: 'sentinel-schema',
} as unknown as CommonModule.StandardSchemaSerializerContextOptions['schema'];

const statusCases = [
  { decorator: mocks.apiOkResponse, status: 200 },
  { decorator: mocks.apiCreatedResponse, status: 201 },
];

describe('apiResponses', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  for (const { decorator, status } of statusCases) {
    it(`should map status ${status} to the correct swagger decorator`, () => {
      ApiResponses(schema, { [status]: 'description' });

      expect(decorator.decorator).toHaveBeenCalledWith({
        description: 'description',
        standardSchema: schema,
      });
    });
  }

  it('should pass the schema to SerializeOptions', () => {
    ApiResponses(schema, { 200: 'ok' });

    expect(mocks.serializeOptions.decorator).toHaveBeenCalledWith({ schema });
  });

  it('should apply SerializeOptions and the response decorator to the target', () => {
    class Target {
      run(): void {}
    }

    const composed = ApiResponses(schema, { 200: 'ok' });

    composed(Target);

    expect(mocks.serializeOptions.applied).toHaveBeenCalledWith(Target);
    expect(mocks.apiOkResponse.applied).toHaveBeenCalledWith(Target);
    expect(mocks.serializeOptions.applied.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.apiOkResponse.applied.mock.invocationCallOrder[0],
    );
  });
});
