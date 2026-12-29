import type { AuthFormState } from '@feature/auth/auth.errors';
import type { EmailDto } from '@hireline/contracts/auth';

import { endpoints } from '@constants/endpoints';
import { describeAuthError } from '@feature/auth/auth.errors';
import { forgotPasswordCooldownOptions, forgotPasswordOpts } from '@feature/auth/auth.options';
import { useAppForm, withForm } from '@hooks/use-app-form';
import { formatCountdown, useCooldown } from '@hooks/use-cooldown';
import { api } from '@lib/request';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useHydrated } from '@tanstack/react-router';
import { type SubmitEvent, useCallback, useState } from 'react';

import { CooldownLiveRegion } from './cooldown-live-region';

type ButtonLabel = 'Send reset link' | `Send reset link in ${string}` | 'Link sent';

type FieldProps = AuthFormState & {
  buttonLabel: ButtonLabel;
  disabled: boolean;
  secondsLeft: number;
};

const defaultProps: FieldProps = {
  buttonLabel: 'Send reset link',
  disabled: false,
  fieldErrors: {},
  message: undefined,
  secondsLeft: 0,
};

const ForgotPasswordFields = withForm({
  ...forgotPasswordOpts,
  props: defaultProps,
  render: ({ disabled, fieldErrors, form, message, buttonLabel, secondsLeft }) => {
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
                    disabled={disabled}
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

export const ForgotPasswordForm = () => {
  const hydrated = useHydrated();
  const queryClient = useQueryClient();
  const forgotPassword = useMutation({
    mutationFn: (body: EmailDto) => api.post<void>(endpoints.auth.forgotPassword.forgot, body),
    onSuccess: async (_data, variables) => {
      setButtonLabel('Link sent');
      // Invalidate the cooldown query so the client re-reads retryAfter from the server.
      await queryClient.invalidateQueries({
        queryKey: forgotPasswordCooldownOptions(variables.email).queryKey,
      });
    },
  });

  const [buttonLabel, setButtonLabel] = useState<ButtonLabel>('Send reset link');
  const [submittedEmail, setSubmittedEmail] = useState<string | undefined>();

  // Extract cooldown state before using it in the form
  const { secondsLeft } = useCooldown(forgotPasswordCooldownOptions(submittedEmail ?? ''));

  const isCooldownActive = secondsLeft > 0;

  const form = useAppForm({
    ...forgotPasswordOpts,
    onSubmit: async ({ value }) => {
      const email = value.email;
      setSubmittedEmail(email);

      try {
        await forgotPassword.mutateAsync(value);
      } catch {
        // Nothing to do: the error is kept in `signIn.error` and rendered below.
        // Catching also keeps TanStack Form from treating the submit as crashed.
      }

      // Restart the cooldown query on settle (success or 429).
      await queryClient.invalidateQueries({
        queryKey: forgotPasswordCooldownOptions(email).queryKey,
      });
    },
  });

  const { fieldErrors, message } = describeAuthError(forgotPassword.error);

  const disabled = !hydrated || forgotPassword.isPending || isCooldownActive;

  return (
    <ForgotPasswordFields
      buttonLabel={buttonLabel}
      disabled={disabled}
      fieldErrors={fieldErrors}
      form={form}
      message={message}
      secondsLeft={secondsLeft}
    />
  );
};
