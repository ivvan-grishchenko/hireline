import { z } from 'zod';

const mfaEnrollmentResultSchema = z
  .object({
    secret: z.string().meta({
      description: 'Base32 secret for manual entry into an authenticator app',
      examples: ['JBSWY3DPEHPK3PXP'],
    }),
    uri: z.string().meta({
      description: 'otpauth:// URI to render as a QR code',
      examples: [
        'otpauth://totp/Hireline:jane@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Hireline',
      ],
    }),
  })
  .meta({
    description: 'A pending authenticator enrollment',
    examples: [
      {
        secret: 'JBSWY3DPEHPK3PXP',
        uri: 'otpauth://totp/Hireline:jane@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Hireline',
      },
    ],
  });

const mfaConfirmationResultSchema = z
  .object({
    recoveryCodes: z.array(z.string()).meta({
      description: 'Single-use recovery codes, shown only once',
      examples: [['ABCDE-FGHJK', 'LMNPQ-RSTVW']],
    }),
  })
  .meta({
    description: 'The authenticator was confirmed and recovery codes were generated',
    examples: [{ recoveryCodes: ['ABCDE-FGHJK', 'LMNPQ-RSTVW'] }],
  });

const mfaVerificationResultSchema = z
  .object({
    mfa: z.enum(['pending', 'verified']).meta({
      description: 'Second-factor state of the session after verification',
      examples: ['verified'],
    }),
  })
  .meta({
    description: 'The session passed the second factor',
    examples: [{ mfa: 'verified' }],
  });

export { mfaConfirmationResultSchema, mfaEnrollmentResultSchema, mfaVerificationResultSchema };
