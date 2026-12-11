import { z } from 'zod';

import { emailSchema } from './email.schema';
import { passwordSchema } from './password.schema';

const signUpSchema = z.object({ email: emailSchema, password: passwordSchema });

type SignUpDto = z.infer<typeof signUpSchema>;

export type { SignUpDto };
export { signUpSchema };
