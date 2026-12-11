import type { Span as OtelSpan, SpanOptions, TracerProvider } from '@opentelemetry/api';

import { SpanStatusCode, trace } from '@opentelemetry/api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Span } from './span.decorator';

const fakeSpan = {
  end: vi.fn<() => void>(),
  recordException: vi.fn<(exception: unknown) => void>(),
  setStatus: vi.fn<(status: { code: SpanStatusCode; message?: string }) => void>(),
};

const fakeTracer = {
  startActiveSpan: vi.fn<
    (name: string, options: SpanOptions, callback: (span: OtelSpan) => unknown) => unknown
  >((_name, _options, callback) => callback(fakeSpan as unknown as OtelSpan)),
};

const getTracer = vi.fn<(name: string) => typeof fakeTracer>(() => fakeTracer);

const getDescriptor = (target: object, propertyKey: string): PropertyDescriptor => {
  const descriptor = Object.getOwnPropertyDescriptor(target, propertyKey);

  if (!descriptor) {
    throw new Error(`Missing descriptor for ${propertyKey}`);
  }

  return descriptor;
};

const decorate = (
  target: object,
  propertyKey: string,
  spanName?: string,
  options?: SpanOptions,
): void => {
  const descriptor = getDescriptor(target, propertyKey);

  Span(spanName, options)(target, propertyKey, descriptor);

  Object.defineProperty(target, propertyKey, descriptor);
};

describe('span', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    trace.disable();
    trace.setGlobalTracerProvider({ getTracer } as unknown as TracerProvider);
  });

  afterEach(() => {
    trace.disable();
  });

  describe('span naming', () => {
    it('should use ClassName.method by default', () => {
      class Target {
        run(): string {
          return 'result';
        }
      }

      decorate(Target.prototype, 'run');

      expect(new Target().run()).toBe('result');
      expect(fakeTracer.startActiveSpan).toHaveBeenCalledWith(
        'Target.run',
        {},
        expect.any(Function),
      );
      expect(getTracer.mock.calls[0]?.[0]).toBe('@hireline/server');
    });

    it('should use a custom span name when provided', () => {
      class Target {
        run(): string {
          return 'result';
        }
      }

      decorate(Target.prototype, 'run', 'custom-span');

      new Target().run();

      expect(fakeTracer.startActiveSpan).toHaveBeenCalledWith(
        'custom-span',
        {},
        expect.any(Function),
      );
    });
  });

  describe('span options', () => {
    it('should forward span options to the tracer', () => {
      const options: SpanOptions = { attributes: { component: 'test' } };

      class Target {
        run(): void {}
      }

      decorate(Target.prototype, 'run', undefined, options);

      new Target().run();

      expect(fakeTracer.startActiveSpan).toHaveBeenCalledWith(
        'Target.run',
        options,
        expect.any(Function),
      );
    });

    it('should pass an empty options object when options are omitted', () => {
      class Target {
        run(): void {}
      }

      decorate(Target.prototype, 'run');

      new Target().run();

      expect(fakeTracer.startActiveSpan).toHaveBeenCalledWith(
        'Target.run',
        {},
        expect.any(Function),
      );
    });
  });

  describe('synchronous execution', () => {
    it('should return the original return value', () => {
      const expected = { name: 'value' };

      class Target {
        run(): typeof expected {
          return expected;
        }
      }

      decorate(Target.prototype, 'run');

      expect(new Target().run()).toBe(expected);
    });

    it('should preserve this binding and forward arguments', () => {
      class Target {
        prefix = '>';

        run(...args: unknown[]): string {
          return `${this.prefix} ${args.join(' ')}`;
        }
      }

      decorate(Target.prototype, 'run');

      expect(new Target().run('a', 'b')).toBe('> a b');
    });

    it('should set OK before ending the span', () => {
      class Target {
        run(): number {
          return 1;
        }
      }

      decorate(Target.prototype, 'run');

      new Target().run();

      expect(fakeSpan.setStatus).toHaveBeenCalledWith({ code: SpanStatusCode.OK });
      expect(fakeSpan.recordException).not.toHaveBeenCalled();
      expect(fakeSpan.end).toHaveBeenCalledTimes(1);
      expect(fakeSpan.setStatus.mock.invocationCallOrder[0]).toBeLessThan(
        fakeSpan.end.mock.invocationCallOrder[0],
      );
    });

    it('should record, set ERROR and rethrow a sync Error', () => {
      const error = new Error('sync failure');

      class Target {
        run(): never {
          throw error;
        }
      }

      decorate(Target.prototype, 'run');

      expect(() => new Target().run()).toThrow(error);
      expect(fakeSpan.recordException).toHaveBeenCalledWith(error);
      expect(fakeSpan.setStatus).toHaveBeenCalledWith({
        code: SpanStatusCode.ERROR,
        message: 'sync failure',
      });
      expect(fakeSpan.end).toHaveBeenCalledTimes(1);
      expect(fakeSpan.recordException.mock.invocationCallOrder[0]).toBeLessThan(
        fakeSpan.end.mock.invocationCallOrder[0],
      );
    });

    it('should wrap a non-Error sync throw in an Error', () => {
      const reason = 'sync failure';

      class Target {
        run(): never {
          throw reason;
        }
      }

      decorate(Target.prototype, 'run');

      expect(() => new Target().run()).toThrow(reason);

      const recorded = fakeSpan.recordException.mock.calls[0]?.[0];

      expect(recorded).toBeInstanceOf(Error);

      if (!(recorded instanceof Error)) {
        throw new Error('Expected the recorded exception to be an Error');
      }

      expect(recorded.message).toBe(reason);
      expect(fakeSpan.setStatus).toHaveBeenCalledWith({
        code: SpanStatusCode.ERROR,
        message: reason,
      });
      expect(fakeSpan.end).toHaveBeenCalledTimes(1);
    });
  });

  describe('asynchronous execution', () => {
    it('should set OK, end the span and resolve the value', async () => {
      class Target {
        async run(): Promise<string> {
          return 'async result';
        }
      }

      decorate(Target.prototype, 'run');

      await expect(new Target().run()).resolves.toBe('async result');

      expect(fakeSpan.setStatus).toHaveBeenCalledWith({ code: SpanStatusCode.OK });
      expect(fakeSpan.recordException).not.toHaveBeenCalled();
      expect(fakeSpan.end).toHaveBeenCalledTimes(1);
      expect(fakeSpan.setStatus.mock.invocationCallOrder[0]).toBeLessThan(
        fakeSpan.end.mock.invocationCallOrder[0],
      );
    });

    it('should record, set ERROR, end and rethrow an async Error', async () => {
      const error = new Error('async failure');

      class Target {
        async run(): Promise<never> {
          throw error;
        }
      }

      decorate(Target.prototype, 'run');

      await expect(new Target().run()).rejects.toBe(error);

      expect(fakeSpan.recordException).toHaveBeenCalledWith(error);
      expect(fakeSpan.setStatus).toHaveBeenCalledWith({
        code: SpanStatusCode.ERROR,
        message: 'async failure',
      });
      expect(fakeSpan.end).toHaveBeenCalledTimes(1);
    });

    it('should wrap a non-Error async rejection in an Error', async () => {
      const reason = 'async failure';

      class Target {
        async run(): Promise<never> {
          throw reason;
        }
      }

      decorate(Target.prototype, 'run');

      await expect(new Target().run()).rejects.toThrow(reason);

      const recorded = fakeSpan.recordException.mock.calls[0]?.[0];

      expect(recorded).toBeInstanceOf(Error);

      if (!(recorded instanceof Error)) {
        throw new Error('Expected the recorded exception to be an Error');
      }

      expect(recorded.message).toBe(reason);
      expect(fakeSpan.setStatus).toHaveBeenCalledWith({
        code: SpanStatusCode.ERROR,
        message: reason,
      });
      expect(fakeSpan.end).toHaveBeenCalledTimes(1);
    });
  });
});
