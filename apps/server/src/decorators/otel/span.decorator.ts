import type { Span as OtelSpan, SpanOptions } from '@opentelemetry/api';

import { SpanStatusCode, trace } from '@opentelemetry/api';

/**
 * @Span method decorator
 * Wraps a specific class method in a new OpenTelemetry child span.
 * Automatically handles synchronous/asynchronous execution, records exceptions,
 * and sets correct span statuses (OK or ERROR).
 *
 * @param spanName - Custom name for the span (defaults to ClassName.methodName)
 * @param options - Additional OpenTelemetry SpanOptions
 */
const Span = (spanName?: string, options?: SpanOptions): MethodDecorator => {
  return (
    target: object,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor,
  ): PropertyDescriptor => {
    const originalMethod = descriptor.value as (...args: unknown[]) => unknown;
    const defaultName = `${target.constructor.name}.${String(propertyKey)}`;
    const name = spanName || defaultName;

    descriptor.value = function (this: unknown, ...args: unknown[]): unknown {
      const tracer = trace.getTracer('@hireline/server');

      return tracer.startActiveSpan(name, options ?? {}, (span: OtelSpan) => {
        try {
          const result = originalMethod.apply(this, args);

          if (result instanceof Promise) {
            return result
              .then((resolvedResult: unknown) => {
                span.setStatus({ code: SpanStatusCode.OK });
                return resolvedResult;
              })
              .catch((err: unknown) => {
                const error = err instanceof Error ? err : new Error(String(err));
                span.recordException(error);
                span.setStatus({ code: SpanStatusCode.ERROR, message: error.message });
                throw error;
              })
              .finally(() => span.end());
          }

          span.setStatus({ code: SpanStatusCode.OK });
          span.end();

          return result;
        } catch (error: unknown) {
          const err = error instanceof Error ? error : new Error(String(error));
          span.recordException(err);
          span.setStatus({ code: SpanStatusCode.ERROR, message: err.message });
          span.end();

          throw err;
        }
      });
    };

    return descriptor;
  };
};

export { Span };
