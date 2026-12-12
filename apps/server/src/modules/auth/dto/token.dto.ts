import { signInSchema } from '@hireline/contracts/auth';
import { z } from 'zod';

const tokenRequestSchema = signInSchema.extend({
  code: z
    .string()
    .optional()
    .meta({
      description: 'Six-digit code from the authenticator app, for an account with MFA enrolled',
      examples: ['123456'],
    }),
  recoveryCode: z
    .string()
    .optional()
    .meta({
      description: 'Single-use recovery code, when the authenticator is unavailable',
      examples: ['ABCDE-FGHJK'],
    }),
});

const refreshTokenSchema = z.object({
  refreshToken: z
    .string()
    .min(1)
    .meta({
      description: 'Opaque, single-use refresh token from a previous token response',
      examples: ['0f9c2a7d4e8b1a6c3d5e7f9a0b2c4d6e'],
    }),
});

const tokenPairSchema = z
  .object({
    accessToken: z.string().meta({
      description: 'Short-lived JWT access token',
      examples: ['eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiI0ZjNmIn0.5m9j1f'],
    }),
    expiresIn: z
      .number()
      .int()
      .min(0)
      .meta({
        description: 'Seconds until the access token expires',
        examples: [900],
      }),
    refreshToken: z.string().meta({
      description: 'Opaque, single-use refresh token that renews the access token',
      examples: ['0f9c2a7d4e8b1a6c3d5e7f9a0b2c4d6e'],
    }),
  })
  .meta({
    description: 'An access token and the refresh token that renews it',
    examples: [
      {
        accessToken: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiI0ZjNmIn0.5m9j1f',
        expiresIn: 900,
        refreshToken: '0f9c2a7d4e8b1a6c3d5e7f9a0b2c4d6e',
      },
    ],
  });

type TokenRequestDto = z.infer<typeof tokenRequestSchema>;
type RefreshTokenDto = z.infer<typeof refreshTokenSchema>;

export type { TokenRequestDto, RefreshTokenDto };
export { tokenRequestSchema, refreshTokenSchema, tokenPairSchema };
