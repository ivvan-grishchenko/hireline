import { z } from 'zod';

import { emailSchema } from './email.schema.js';
import { passwordSchema } from './password.schema.js';

const signInSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});
const signInResultSchema = z
  .object({
    mfaRequired: z.boolean().meta({
      description: 'Whether the session waits for a second factor before it is fully signed in',
    }),
  })
  .meta({
    description: 'The session was started',
    examples: [{ mfaRequired: false }],
  });

type SignInDto = z.infer<typeof signInSchema>;
type SignInResultDto = z.infer<typeof signInResultSchema>;

export type { SignInDto, SignInResultDto };
export { signInSchema, signInResultSchema };
