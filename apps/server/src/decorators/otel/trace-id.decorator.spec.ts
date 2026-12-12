import 'reflect-metadata';
import type { ExecutionContext } from '@nestjs/common';
import type { Span as OtelSpan } from '@opentelemetry/api';

import { ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { context, trace } from '@opentelemetry/api';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { TraceId } from './trace-id.decorator';

type ParamFactory = (data: unknown, executionContext: ExecutionContext) => unknown;

const traceId = 'abc123';

const activeSpan = {
  spanContext: vi.fn<() => { spanId: string; traceFlags: number; traceId: string }>(() => ({
    spanId: 'span-id',
    traceFlags: 1,
    traceId,
  })),
} as unknown as OtelSpan;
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

const applyTraceId = (target: object, propertyKey: string): ParamFactory => {
  TraceId()(target, propertyKey, 0);

  return getParamFactory(target, propertyKey);
};

describe('traceId', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    trace.disable();
  });

  it('should return the trace id of the active span', () => {
    class Target {
      run(..._args: unknown[]): void {}
    }

    const factory = applyTraceId(Target.prototype, 'run');
    const getSpan = vi.spyOn(trace, 'getSpan').mockReturnValue(activeSpan);

    expect(factory(undefined, executionContext)).toBe(traceId);
    expect(getSpan).toHaveBeenCalledWith(context.active());
  });

  it('should return undefined when there is no active span', () => {
    class Target {
      run(..._args: unknown[]): void {}
    }

    const factory = applyTraceId(Target.prototype, 'run');

    expect(factory(undefined, executionContext)).toBeUndefined();
  });
});
