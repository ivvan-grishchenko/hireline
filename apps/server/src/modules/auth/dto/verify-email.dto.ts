import { z } from 'zod';

const verificationTokenSchema = z.object({
  token: z
    .string()
    .min(1)
    .meta({
      description: 'Single-use token from the verification email',
      examples: ['0f9c2a7d4e8b1a6c3d5e7f9a0b2c4d6e'],
    }),
});

const emailVerificationResultSchema = z
  .object({
    email: z.email().meta({
      description: 'The email address that was verified',
      examples: ['jane@example.com'],
    }),
    emailVerified: z.literal(true).meta({
      description: 'Always true for a successful verification',
    }),
  })
  .meta({
    description: 'The address was verified',
    examples: [{ email: 'jane@example.com', emailVerified: true }],
  });

type VerificationTokenDto = z.infer<typeof verificationTokenSchema>;

export type { VerificationTokenDto };
export { emailVerificationResultSchema, verificationTokenSchema };
