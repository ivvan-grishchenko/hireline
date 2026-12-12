import 'reflect-metadata';
import type { CallHandler, ExecutionContext } from '@nestjs/common';
import type { Span as OtelSpan } from '@opentelemetry/api';
import type { Observable } from 'rxjs';
import type { Mock, MockInstance } from 'vitest';

import { trace } from '@opentelemetry/api';
import { firstValueFrom, lastValueFrom, of, throwError, toArray } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TracingInterceptor } from './tracing.interceptor';

const executionContext = {} as ExecutionContext;

describe('tracingInterceptor', () => {
  let unit: TracingInterceptor;
  let getActiveSpan: MockInstance<typeof trace.getActiveSpan>;
  let span: {
    recordException: Mock<(exception: unknown) => void>;
    setAttribute: Mock<(key: string, value: unknown) => void>;
  };
  let next: CallHandler;
  let handle: Mock<() => Observable<unknown>>;

  const stubNext = (source: Observable<unknown>): void => {
    handle = vi.fn<() => Observable<unknown>>(() => source);
    next = { handle };
  };

  beforeEach(() => {
    unit = new TracingInterceptor();
    span = {
      recordException: vi.fn<(exception: unknown) => void>(),
      setAttribute: vi.fn<(key: string, value: unknown) => void>(),
    };
    getActiveSpan = vi.spyOn(trace, 'getActiveSpan').mockReturnValue(span as unknown as OtelSpan);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    trace.disable();
  });

  describe('active span', () => {
    it('should pass through the emitted value', async () => {
      const value = { marker: 'value' };

      stubNext(of(value));

      const result = await firstValueFrom(unit.intercept(executionContext, next));

      expect(result).toBe(value);
    });

    it('should not alter values or completion of the stream', async () => {
      stubNext(of(1, 2, 3));

      const result = await lastValueFrom(unit.intercept(executionContext, next).pipe(toArray()));

      expect(result).toEqual([1, 2, 3]);
    });

    it('should forward completion of an empty stream', async () => {
      stubNext(of());

      const result = await lastValueFrom(unit.intercept(executionContext, next).pipe(toArray()));

      expect(result).toEqual([]);
    });

    it('should not touch the span when the handler succeeds', async () => {
      stubNext(of('value'));

      await firstValueFrom(unit.intercept(executionContext, next));

      expect(span.recordException).not.toHaveBeenCalled();
      expect(span.setAttribute).not.toHaveBeenCalled();
    });

    it('should record the error on the span and rethrow it', async () => {
      const error = new Error('handler failed');

      stubNext(throwError(() => error));

      await expect(lastValueFrom(unit.intercept(executionContext, next))).rejects.toBe(error);
      expect(span.recordException).toHaveBeenCalledTimes(1);
      expect(span.recordException).toHaveBeenCalledWith(error);
      expect(span.setAttribute).toHaveBeenCalledTimes(1);
      expect(span.setAttribute).toHaveBeenCalledWith('error', true);
    });

    it('should record a non error rejection as is', async () => {
      const error = 'handler failed';

      stubNext(throwError(() => error));

      await expect(lastValueFrom(unit.intercept(executionContext, next))).rejects.toBe(error);
      expect(span.recordException).toHaveBeenCalledWith(error);
      expect(span.setAttribute).toHaveBeenCalledWith('error', true);
    });

    it('should resolve the active span for every intercept', () => {
      stubNext(of('value'));

      unit.intercept(executionContext, next);
      unit.intercept(executionContext, next);

      expect(getActiveSpan).toHaveBeenCalledTimes(2);
      expect(handle).toHaveBeenCalledTimes(2);
    });
  });

  describe('no active span', () => {
    beforeEach(() => {
      getActiveSpan.mockReturnValue(undefined);
    });

    it('should pass through the emitted value', async () => {
      const value = { marker: 'value' };

      stubNext(of(value));

      const result = await firstValueFrom(unit.intercept(executionContext, next));

      expect(result).toBe(value);
    });

    it('should propagate the error without throwing from the tap handler', async () => {
      const error = new Error('handler failed');

      stubNext(throwError(() => error));

      await expect(lastValueFrom(unit.intercept(executionContext, next))).rejects.toBe(error);
      expect(span.recordException).not.toHaveBeenCalled();
      expect(span.setAttribute).not.toHaveBeenCalled();
    });
  });
});
