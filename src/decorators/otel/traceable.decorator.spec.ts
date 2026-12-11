import type { Span as OtelSpan, SpanOptions, TracerProvider } from '@opentelemetry/api';

import { trace } from '@opentelemetry/api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Traceable } from './traceable.decorator';

const fakeSpan = {
  end: vi.fn<() => void>(),
  recordException: vi.fn<(exception: unknown) => void>(),
  setStatus: vi.fn<(status: unknown) => void>(),
};

const fakeTracer = {
  startActiveSpan: vi.fn<
    (name: string, options: SpanOptions, callback: (span: OtelSpan) => unknown) => unknown
  >((_name, _options, callback) => callback(fakeSpan as unknown as OtelSpan)),
};

const getTracer = vi.fn<(name: string) => typeof fakeTracer>(() => fakeTracer);

const createService = () => {
  class Service {
    greet(name: string): string {
      return `hello ${name}`;
    }

    load(): Promise<number> {
      return Promise.resolve(42);
    }
  }

  Object.defineProperty(Service.prototype, 'version', {
    configurable: true,
    value: 42,
    writable: true,
  });

  return Service;
};

const readProperty = (target: object, propertyKey: string): unknown => {
  const descriptor = Object.getOwnPropertyDescriptor(target, propertyKey);

  const value: unknown = descriptor?.value;

  return value;
};

describe('traceable', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    trace.disable();
    trace.setGlobalTracerProvider({ getTracer } as unknown as TracerProvider);
  });

  afterEach(() => {
    trace.disable();
  });

  it('should wrap every prototype method with a ClassName.method span', async () => {
    const Service = createService();

    Traceable()(Service);

    const instance = new Service();

    instance.greet('world');
    await instance.load();

    expect(fakeTracer.startActiveSpan.mock.calls.map((call) => call[0])).toEqual([
      'Service.greet',
      'Service.load',
    ]);
  });

  it('should forward shared options to every span', () => {
    const options: SpanOptions = { attributes: { service: 'test' } };
    const Service = createService();

    Traceable(options)(Service);

    new Service().greet('world');

    expect(fakeTracer.startActiveSpan).toHaveBeenCalledWith(
      'Service.greet',
      options,
      expect.any(Function),
    );
  });

  it('should keep wrapped methods working and returning values', async () => {
    const Service = createService();

    Traceable()(Service);

    const instance = new Service();

    expect(instance.greet('world')).toBe('hello world');
    await expect(instance.load()).resolves.toBe(42);
  });

  it('should leave non-function properties untouched', () => {
    const Service = createService();
    const original = readProperty(Service.prototype, 'version');

    Traceable()(Service);

    expect(readProperty(Service.prototype, 'version')).toBe(original);
    expect(readProperty(Service.prototype, 'version')).toBe(42);
  });

  it('should not wrap the constructor', () => {
    const Service = createService();

    Traceable()(Service);

    expect(Service.prototype.constructor).toBe(Service);
  });
});
