import type { AuthFormState } from '@feature/auth/auth.errors';
import type { EmailDto } from '@hireline/contracts/auth';

import { Alert, AlertDescription, AlertTitle } from '@components/ui/alert';
import { Button } from '@components/ui/button';
import { endpoints } from '@constants/endpoints';
import { describeAuthError } from '@feature/auth/auth.errors';
import { forgotPasswordCooldownOptions, forgotPasswordOpts } from '@feature/auth/auth.options';
import { useAppForm, withForm } from '@hooks/use-app-form';
import { formatCountdown, useCooldown } from '@hooks/use-cooldown';
import { api } from '@lib/request';
import { createSessionStore } from '@lib/session-store';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useHydrated } from '@tanstack/react-router';
import { AlertCircleIcon } from 'lucide-react';
import { type SubmitEvent, useCallback, useEffect, useRef, useState } from 'react';

import { CooldownLiveRegion } from './cooldown-live-region';

type ButtonLabel = 'Send reset link' | `Send reset link in ${string}` | 'Link sent';

const defaultButtonLabel: ButtonLabel = 'Send reset link';

type FieldProps = AuthFormState & {
  buttonLabel: ButtonLabel;
  disabled: boolean;
  inputDisabled: boolean;
  onEmailChange?: (value: string) => void;
  secondsLeft: number;
};

const defaultProps: FieldProps = {
  buttonLabel: defaultButtonLabel,
  disabled: false,
  fieldErrors: {},
  inputDisabled: false,
  message: undefined,
  secondsLeft: 0,
};

const ForgotPasswordFields = withForm({
  ...forgotPasswordOpts,
  props: defaultProps,
  render: ({
    disabled,
    fieldErrors,
    form,
    inputDisabled,
    message,
    onEmailChange,
    buttonLabel,
    secondsLeft,
  }) => {
    const handleSubmit = useCallback(
      (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      },
      [form],
    );

    return (
      <form.AppForm>
        <form onSubmit={handleSubmit}>
          <div className="flex flex-col gap-4">
            <form.FormAlert message={message} />

            <form.AppField name="email">
              {(field) => (
                <>
                  <field.TextField
                    autoComplete="username"
                    disabled={inputDisabled}
                    onChange={onEmailChange}
                    error={fieldErrors['email']}
                    id="email"
                    label="Email"
                    placeholder="you@example.com"
                    type="email"
                  />
                  {/* Announce cooldown countdown to screen readers */}
                  <CooldownLiveRegion secondsLeft={secondsLeft} />
                </>
              )}
            </form.AppField>

            <form.SubmitButton disabled={disabled}>
              {secondsLeft > 0 ? `Send reset link in ${formatCountdown(secondsLeft)}` : buttonLabel}
            </form.SubmitButton>
          </div>
        </form>
      </form.AppForm>
    );
  },
});

// The last submitted address, kept for this tab only so a refresh can
// restore the cooldown countdown (the server reads it back on mount).
const submittedEmailStorageKey = 'forgot-password-email';
const forgotPasswordStore = createSessionStore(submittedEmailStorageKey);

export const ForgotPasswordForm = () => {
  const hydrated = useHydrated();
  const queryClient = useQueryClient();
  const forgotPassword = useMutation({
    mutationFn: (body: EmailDto) => api.post<void>(endpoints.auth.forgotPassword.forgot, body),
  });

  const [buttonLabel, setButtonLabel] = useState<ButtonLabel>(defaultButtonLabel);
  const [submittedEmail, setSubmittedEmail] = useState<string | undefined>();

  const {
    secondsLeft,
    isPending: isCooldownPending,
    isError: isCooldownError,
    refetch: refetchCooldown,
  } = useCooldown(forgotPasswordCooldownOptions(submittedEmail ?? ''));

  const isCooldownActive = secondsLeft > 0;

  // Once an active countdown reaches zero the submitted address and the
  // 'Link sent' label are stale: drop both (the address stays in the field).
  const wasCooldownActive = useRef(false);

  useEffect(() => {
    if (isCooldownActive) {
      wasCooldownActive.current = true;
    } else if (wasCooldownActive.current) {
      wasCooldownActive.current = false;
      // oxlint-disable-next-line react/set-state-in-effect
      setButtonLabel(defaultButtonLabel);
      setSubmittedEmail(undefined);
      forgotPasswordStore.clear();
    }
  }, [isCooldownActive]);

  // Editing the address abandons the submitted one: stop tracking its
  // cooldown and forget the 'Link sent' state for it.
  const handleEmailChange = useCallback(
    (value: string) => {
      if (value !== submittedEmail) {
        setSubmittedEmail(undefined);
        setButtonLabel(defaultButtonLabel);
        forgotPasswordStore.clear();
      }
    },
    [submittedEmail],
  );

  const form = useAppForm({
    ...forgotPasswordOpts,
    onSubmit: async ({ value }) => {
      const email = value.email;
      setSubmittedEmail(email);
      forgotPasswordStore.set(email);

      try {
        await forgotPassword.mutateAsync(value);
        setButtonLabel('Link sent');
      } catch {
        setButtonLabel(defaultButtonLabel);
        // Nothing else to do: the error is kept in `forgotPassword.error` and
        // rendered below. Catching also keeps TanStack Form from treating
        // the submit as crashed.
      } finally {
        // The one settle invalidation (success or 429): re-read retryAfter
        // from the server and restart the countdown from it.
        await queryClient.invalidateQueries({
          queryKey: forgotPasswordCooldownOptions(email).queryKey,
        });
      }
    },
  });

  // Restore the address submitted earlier in this tab, if any, so the
  // cooldown query re-runs and the countdown reappears after a refresh.
  // Read after mount (not during render) so the server-rendered empty field
  // can't mismatch the hydrated one.
  useEffect(() => {
    const stored = forgotPasswordStore.get();

    if (!stored) return;

    // oxlint-disable-next-line react/set-state-in-effect
    setSubmittedEmail(stored);
    form.setFieldValue('email', stored);
  }, [form]);

  const { fieldErrors, message } = describeAuthError(forgotPassword.error);

  // Only the submit action waits out the cooldown; the address stays
  // editable so a typo can be corrected (which resets the tracking above).
  const disabled =
    !hydrated ||
    forgotPassword.isPending ||
    isCooldownActive ||
    isCooldownPending ||
    isCooldownError;

  return (
    <div className="flex flex-col gap-4">
      {isCooldownError && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Couldn't check when you can resend</AlertTitle>
          <AlertDescription>
            Sending is paused until we can reach the server.
            <Button className="ml-2" size="sm" variant="outline" onClick={refetchCooldown}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <ForgotPasswordFields
        buttonLabel={buttonLabel}
        disabled={disabled}
        fieldErrors={fieldErrors}
        form={form}
        inputDisabled={!hydrated || forgotPassword.isPending}
        message={message}
        onEmailChange={handleEmailChange}
        secondsLeft={secondsLeft}
      />
    </div>
  );
};
