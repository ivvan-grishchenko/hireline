// For string params, encode them: (slug: string) => `/users/${encodeURIComponent(slug)}` as const
const endpoints = {
  auth: {
    emailVerification: {
      resend: '/auth/email/verification',
      resendCooldown: '/auth/email/verification/cooldown',
      verify: '/auth/email/verify',
    },
    forgotPassword: {
      forgot: '/auth/password/forgot',
      forgotCooldown: '/auth/password/forgot/cooldown',
      reset: '/auth/password/reset',
    },
    me: '/auth/me',
    mfa: {
      confirm: '/auth/mfa/confirm',
      disable: '/auth/mfa/disable',
      enroll: '/auth/mfa/enroll',
      verify: '/auth/mfa/verify',
    },
    session: (id: string) => `/auth/sessions/${encodeURIComponent(id)}` as const,
    sessions: '/auth/sessions',
    signIn: '/auth/sign-in',
    signOut: '/auth/sign-out',
    signOutEverywhere: '/auth/sign-out-everywhere',
    signUp: '/auth/sign-up',
  },
} as const;

// Collects every string and every function return type in `endpoints` into one union
type Leaves<T> = T extends string
  ? T
  : T extends (...args: never[]) => infer R
    ? R
    : T extends object
      ? { [K in keyof T]: Leaves<T[K]> }[keyof T]
      : never;

type ApiPath = Leaves<typeof endpoints>;

export type { ApiPath };
export { endpoints };
