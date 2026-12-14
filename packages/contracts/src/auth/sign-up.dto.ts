import { z } from 'zod';

import { emailSchema } from './email.schema.js';
import { passwordSchema } from './password.schema.js';

const signUpSchema = z.object({
  email: emailSchema,
  name: z
    .string('Enter a valid name')
    .trim()
    .transform((value) => (value === '' ? undefined : value))
    .optional()
    .meta({ description: 'User name', examples: ['John Doe'] }),
  password: passwordSchema,
});

type SignUpDto = z.infer<typeof signUpSchema>;

export type { SignUpDto };
export { signUpSchema };
