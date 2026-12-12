import { z } from 'zod';

const sessionSummarySchema = z.object({
  createdAt: z.iso.datetime().meta({
    description: 'When the session was created',
    examples: ['2026-11-12T09:30:00.000Z'],
  }),
  current: z.boolean().meta({
    description: 'Whether this is the session that made the request',
  }),
  id: z.string().meta({
    description: 'Session id, used to end the session',
    examples: ['0f9c2a7d4e8b1a6c3d5e7f9a0b2c4d6e'],
  }),
  lastActiveAt: z.iso.datetime().meta({
    description: 'Last activity on the session',
    examples: ['2026-11-12T10:15:00.000Z'],
  }),
  userAgent: z
    .string()
    .nullable()
    .meta({
      description: 'User agent recorded when the session was created, when one was available',
      examples: ['Mozilla/5.0 (Windows NT 10.0; Win64; x64)'],
    }),
});

const sessionListSchema = z.array(sessionSummarySchema).meta({
  description: 'Sessions still signed in for the current user',
  examples: [
    [
      {
        createdAt: '2026-11-12T09:30:00.000Z',
        current: true,
        id: '0f9c2a7d4e8b1a6c3d5e7f9a0b2c4d6e',
        lastActiveAt: '2026-11-12T10:15:00.000Z',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      },
    ],
  ],
});

export { sessionListSchema, sessionSummarySchema };
