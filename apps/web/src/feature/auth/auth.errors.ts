import { ApiError } from "@lib/request";

type AuthFormState = {
  fieldErrors: Record<string, string>;
  message?: string;
};

const noFieldErrors: Record<string, string> = {};

type DescribeAuthErrorOptions = {
  /** Message shown for a 409. Sign-up uses this to point at the email field. */
  conflictMessage?: string;

  /** Message shown for a 401. Sign-in uses this; sign-up typically has no 401. */
  invalidCredentialsMessage?: string;

  /** Whether a pending second-factor step should be reported by the form. */
  mfaRequired?: boolean;

  /** Message shown for a 400. Email verification uses this */
  verifyLinkExpiredMessage?: string;
};

/** Maps a mutation's error (and sign-in result) onto what an auth form displays. */
const describeAuthError = (
  error: Error | null,
  {
    mfaRequired,
    invalidCredentialsMessage,
    conflictMessage,
    verifyLinkExpiredMessage,
  }: DescribeAuthErrorOptions = {},
): AuthFormState => {
  if (mfaRequired) {
    return {
      fieldErrors: noFieldErrors,
      message: "A second factor is required. That screen is coming soon.",
    };
  }

  if (!error) return { fieldErrors: noFieldErrors, message: undefined };

  if (error instanceof ApiError) {
    switch (error.status) {
      case 400: {
        return {
          fieldErrors: noFieldErrors,
          message: verifyLinkExpiredMessage ?? error.message,
        };
      }
      case 409:
        return {
          fieldErrors: conflictMessage ? { email: conflictMessage } : noFieldErrors,
          message: conflictMessage ?? error.message,
        };
      case 422:
        return {
          fieldErrors: error.fieldErrors(),
          message: "Please check the highlighted fields.",
        };
      case 401:
        return {
          fieldErrors: noFieldErrors,
          message: invalidCredentialsMessage ?? error.message,
        };
      case 429:
        return {
          fieldErrors: noFieldErrors,
          message: "Too many attempts. Please wait a few minutes and try again.",
        };
      default:
        return { fieldErrors: noFieldErrors, message: error.message };
    }
  }

  return { fieldErrors: noFieldErrors, message: "Something went wrong. Please try again." };
};

export { describeAuthError, noFieldErrors };
export type { AuthFormState };
