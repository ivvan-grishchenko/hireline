import type { SpanOptions } from '@opentelemetry/api';

import { Span } from '@decorator/otel/span.decorator';

/**
 * @Traceable Class Decorator
 * Automatically applies the @Span decorator to every public method found
 * inside a class prototype, saving you from annotating individual methods one by one.
 *
 * @param options - Shared SpanOptions applied across all methods in the class
 */
const Traceable = (options?: SpanOptions): ClassDecorator => {
  return (target: Function): void => {
    const prototype = target.prototype as Record<string, unknown>;
    const propertyNames = Object.getOwnPropertyNames(prototype);

    for (const propertyName of propertyNames) {
      if (propertyName === 'constructor') continue;

      const descriptor = Object.getOwnPropertyDescriptor(prototype, propertyName);

      if (descriptor && typeof descriptor.value === 'function') {
        const customSpanName = `${target.name}.${propertyName}`;

        Span(customSpanName, options)(prototype, propertyName, descriptor);

        Object.defineProperty(prototype, propertyName, descriptor);
      }
    }
  };
};

export { Traceable };
