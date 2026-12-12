// For string params, encode them: (slug: string) => `/users/${encodeURIComponent(slug)}` as const
const endpoints = {
  auth: {
    forgotPassword: '/auth/password/forgot',
    mfa: {
      confirm: '/auth/mfa/confirm',
      disable: '/auth/mfa/disable',
      enroll: '/auth/mfa/enroll',
      verify: '/auth/mfa/verify',
    },
    resendVerification: '/auth/email/verification',
    resetPassword: '/auth/password/reset',
    session: (id: string) => `/auth/sessions/${encodeURIComponent(id)}` as const,
    sessions: '/auth/sessions',
    signIn: '/auth/sign-in',
    signOut: '/auth/sign-out',
    signOutEverywhere: '/auth/sign-out-everywhere',
    signUp: '/auth/sign-up',
    verifyEmail: '/auth/email/verify',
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
