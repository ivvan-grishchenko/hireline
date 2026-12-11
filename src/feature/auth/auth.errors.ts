import { ApiError } from '@lib/request';

type AuthFormState = {
  fieldErrors: Record<string, string>;
  message?: string;
};

const noFieldErrors: Record<string, string> = {};

type DescribeAuthErrorOptions = {
  /** Whether a pending second-factor step should be reported by the form. */
  mfaRequired?: boolean;
  /** Message shown for a 401. Sign-in uses this; sign-up typically has no 401. */
  invalidCredentialsMessage?: string;
  /** Message shown for a 409. Sign-up uses this to point at the email field. */
  conflictMessage?: string;
};

/** Maps a mutation's error (and sign-in result) onto what an auth form displays. */
const describeAuthError = (
  error: Error | null,
  { mfaRequired, invalidCredentialsMessage, conflictMessage }: DescribeAuthErrorOptions = {},
): AuthFormState => {
  if (mfaRequired) {
    return {
      fieldErrors: noFieldErrors,
      message: 'A second factor is required. That screen is coming soon.',
    };
  }

  if (!error) return { fieldErrors: noFieldErrors, message: undefined };

  if (error instanceof ApiError) {
    switch (error.status) {
      case 409:
        return {
          fieldErrors: conflictMessage ? { email: conflictMessage } : noFieldErrors,
          message: conflictMessage ?? error.message,
        };
      case 422:
        return {
          fieldErrors: error.fieldErrors(),
          message: 'Please check the highlighted fields.',
        };
      case 401:
        return {
          fieldErrors: noFieldErrors,
          message: invalidCredentialsMessage ?? error.message,
        };
      default:
        return { fieldErrors: noFieldErrors, message: error.message };
    }
  }

  return { fieldErrors: noFieldErrors, message: 'Something went wrong. Please try again.' };
};

export { describeAuthError, noFieldErrors };
export type { AuthFormState };
