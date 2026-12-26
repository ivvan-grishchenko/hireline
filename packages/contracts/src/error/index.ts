import { z } from 'zod';

const exceptionDetailSchema = z.object({
  message: z.string().meta({
    description: 'Why the field failed validation',
    examples: ['Invalid email address'],
  }),
  path: z.string().meta({
    description: 'Dot-separated path of the field that failed validation',
    examples: ['email'],
  }),
});

type ExceptionDetail = z.infer<typeof exceptionDetailSchema>;

const exceptionSchema = z
  .object({
    details: z.array(exceptionDetailSchema).optional(),
    errorCode: z.string().meta({
      description: 'Machine-readable error code, derived from the HTTP status',
      examples: ['CONFLICT'],
    }),
    message: z.string().meta({
      description: 'Human-readable error message',
      examples: ['Account already exists'],
    }),
    path: z.string().meta({
      description: 'Request path that produced the error',
      examples: ['/auth/sign-up'],
    }),
    retryAfter: z
      .number()
      .int()
      .nonnegative()
      .optional()
      .meta({
        description: 'Seconds to wait before retrying; present on 429 responses',
        examples: [60],
      }),
    statusCode: z.number().int().min(100).max(599),
    timestamp: z.iso.datetime().meta({
      description: 'Time the error was produced, in ISO 8601 format',
      examples: ['2026-11-02T18:30:00.000Z'],
    }),
  })
  .meta({
    description: 'Error response produced by the global exception filter',
  });

type Exception = z.infer<typeof exceptionSchema>;

export type { Exception, ExceptionDetail };
export { exceptionSchema };
