import type { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';

import { Injectable } from '@nestjs/common';
import { trace } from '@opentelemetry/api';
import { tap } from 'rxjs';

@Injectable()
export class TracingInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler) {
    const span = trace.getActiveSpan();

    // TODO: attach user id to span attribute

    return next.handle().pipe(
      tap({
        error: (err) => {
          span?.recordException(err);
          span?.setAttribute('error', true);
        },
      }),
    );
  }
}
