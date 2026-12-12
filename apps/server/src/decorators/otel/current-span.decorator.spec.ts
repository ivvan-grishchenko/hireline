import 'reflect-metadata';
import type { ExecutionContext } from '@nestjs/common';
import type { Span as OtelSpan } from '@opentelemetry/api';

import { ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { context, trace } from '@opentelemetry/api';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CurrentSpan } from './current-span.decorator';

type ParamFactory = (data: unknown, executionContext: ExecutionContext) => unknown;

const fakeSpan = { marker: 'span' } as unknown as OtelSpan;
const executionContext = {} as ExecutionContext;

const getParamFactory = (target: object, propertyKey: string): ParamFactory => {
  const metadata: Record<string, { factory?: ParamFactory }> | undefined = Reflect.getMetadata(
    ROUTE_ARGS_METADATA,
    target.constructor,
    propertyKey,
  );

  const entry = Object.values(metadata ?? {}).find((value) => typeof value.factory === 'function');

  if (!entry?.factory) {
    throw new Error(`No custom parameter decorator registered for ${propertyKey}`);
  }

  return entry.factory;
};

const applyCurrentSpan = (target: object, propertyKey: string): ParamFactory => {
  CurrentSpan()(target, propertyKey, 0);

  return getParamFactory(target, propertyKey);
};

describe('currentSpan', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    trace.disable();
  });

  it('should return the active span', () => {
    class Target {
      run(..._args: unknown[]): void {}
    }

    const factory = applyCurrentSpan(Target.prototype, 'run');
    const getSpan = vi.spyOn(trace, 'getSpan').mockReturnValue(fakeSpan);

    expect(factory(undefined, executionContext)).toBe(fakeSpan);
    expect(getSpan).toHaveBeenCalledWith(context.active());
  });

  it('should return undefined when there is no active span', () => {
    class Target {
      run(..._args: unknown[]): void {}
    }

    const factory = applyCurrentSpan(Target.prototype, 'run');

    expect(factory(undefined, executionContext)).toBeUndefined();
  });
});
