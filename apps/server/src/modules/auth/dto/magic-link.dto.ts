import { emailSchema } from '@hireline/contracts/auth';
import { z } from 'zod';

const magicLinkRequestSchema = emailSchema.extend({
  redirectTo: z
    .string()
    .optional()
    .meta({
      description: 'Relative path to land on after signing in; anything else is ignored',
      examples: ['/dashboard'],
    }),
});

const magicLinkTokenSchema = z.object({
  token: z
    .string()
    .min(1)
    .meta({
      description: 'Single-use token from the magic link URL',
      examples: ['0f9c2a7d4e8b1a6c3d5e7f9a0b2c4d6e'],
    }),
});

const magicLinkResultSchema = z
  .object({
    mfaRequired: z.boolean().meta({
      description: 'Whether the session waits for a second factor before it is fully signed in',
    }),
    redirectTo: z.string().meta({
      description: 'Path to land on after signing in; `/` when the link carried none',
      examples: ['/dashboard'],
    }),
  })
  .meta({
    description: 'The link was used and the session was started',
    examples: [{ mfaRequired: false, redirectTo: '/dashboard' }],
  });

type MagicLinkRequestDto = z.infer<typeof magicLinkRequestSchema>;
type MagicLinkTokenDto = z.infer<typeof magicLinkTokenSchema>;

export type { MagicLinkRequestDto, MagicLinkTokenDto };
export { magicLinkRequestSchema, magicLinkResultSchema, magicLinkTokenSchema };
