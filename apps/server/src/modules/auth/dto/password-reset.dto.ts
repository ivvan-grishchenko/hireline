import { z } from 'zod';

const emailSchema = z.object({
  email: z.email().meta({
    description: 'Email address of the account to reset the password for',
    examples: ['jane@example.com'],
  }),
});

const resetPasswordSchema = z.object({
  password: z
    .string()
    .min(8)
    .max(128)
    .meta({
      description: 'New password, 8 to 128 characters long',
      examples: ['correct-horse-battery-staple'],
    }),
  token: z
    .string()
    .min(1)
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

type EmailDto = z.infer<typeof emailSchema>;
type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;

export type { EmailDto, ResetPasswordDto };
export { emailSchema, passwordResetResultSchema, resetPasswordSchema };
