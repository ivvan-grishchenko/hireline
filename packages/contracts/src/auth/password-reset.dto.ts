import { z } from 'zod';

import { retryAfterSchema } from '../common';
import { emailSchema as zodEmailSchema } from './email.schema';
import { passwordSchema } from './password.schema';

const emailSchema = z.object({
  email: zodEmailSchema,
});
const resetPasswordSchema = z.object({
  password: passwordSchema,
  token: z
    .string('Must be a valid token')
    .min(1, 'Must be a valid token')
    .meta({
      description: 'Single-use token from the password reset email',
      examples: ['0f9c2a7d4e8b1a6c3d5e7f9a0b2c4d6e'],
    }),
});
const passwordResetResultSchema = z
  .object({
    mfaRequired: z.boolean().meta({
      description: 'Whether the session waits for a second factor before it is fully signed in',
    }),
  })
  .meta({
    description: 'Password changed and the session was started',
    examples: [{ mfaRequired: false }],
  });
const forgotPasswordCooldownSchema = z
  .object({
    retryAfter: retryAfterSchema,
  })
  .meta({ examples: [{ retryAfter: 60 }] });

type EmailDto = z.infer<typeof emailSchema>;
type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;
type ResetPasswordResultDto = z.infer<typeof passwordResetResultSchema>;
type ForgotPasswordCooldownDto = z.infer<typeof forgotPasswordCooldownSchema>;

export type { EmailDto, ResetPasswordDto, ResetPasswordResultDto, ForgotPasswordCooldownDto };
export {
  emailSchema,
  resetPasswordSchema,
  passwordResetResultSchema,
  forgotPasswordCooldownSchema,
};
