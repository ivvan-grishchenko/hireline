import type { ExecutionContext } from '@nestjs/common';

import { createParamDecorator } from '@nestjs/common';
import { context, trace } from '@opentelemetry/api';

/**
 * @TraceId Parameter Decorator
 * NestJS custom parameter decorator that extracts the unique Trace ID
 * from the active OpenTelemetry context and injects it as a string.
 *
 * Usage: @TraceId() traceId: string | undefined
 */
export const TraceId = createParamDecorator(
  (_data: never, _ctx: ExecutionContext): string | undefined => {
    const activeSpan = trace.getSpan(context.active());
    return activeSpan?.spanContext().traceId;
  },
);
