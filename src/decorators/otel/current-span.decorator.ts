import type { ExecutionContext } from '@nestjs/common';
import type { Span } from '@opentelemetry/api';

import { createParamDecorator } from '@nestjs/common';
import { context, trace } from '@opentelemetry/api';

/**
 * @CurrentSpan Parameter Decorator
 * NestJS custom parameter decorator that extracts and injects the
 * currently active OpenTelemetry Span directly into a controller or service method argument.
 *
 * Usage: @CurrentSpan() span: Span | undefined
 */
export const CurrentSpan = createParamDecorator(
  (_data: never, _ctx: ExecutionContext): Span | undefined => {
    return trace.getSpan(context.active());
  },
);
