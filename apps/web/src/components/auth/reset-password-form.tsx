import type { AuthFormState } from '@feature/auth/auth.errors';

import { describeAuthError } from '@feature/auth/auth.errors';
import { resetPasswordMutation, resetPasswordOpts } from '@feature/auth/auth.options';
import { useAppForm, withForm } from '@hooks/use-app-form';
import { useHydrated } from '@tanstack/react-router';
import { type FC, type SubmitEvent, useCallback } from 'react';

type FieldProps = AuthFormState & { disabled: boolean };

const defaultProps: FieldProps = {
  disabled: false,
  fieldErrors: {},
  message: undefined,
};

const ResetPasswordFields = withForm({
  ...resetPasswordOpts,
  props: defaultProps,
  render: ({ disabled, fieldErrors, form, message }) => {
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

            <form.AppField name="password">
              {(field) => (
                <field.PasswordField
                  autoComplete="new-password"
                  disabled={disabled}
                  error={fieldErrors['password']}
                  id="password"
                  label="New password"
                  placeholder="Create a new password"
                />
              )}
            </form.AppField>

            <form.AppField name="confirmPassword">
              {(field) => (
                <field.PasswordField
                  autoComplete="new-password"
                  disabled={disabled}
                  error={fieldErrors['confirmPassword']}
                  id="confirmPassword"
                  label="Confirm password"
                  placeholder="Repeat your new password"
                />
              )}
            </form.AppField>

            <form.SubmitButton disabled={disabled}>Reset password</form.SubmitButton>
          </div>
        </form>
      </form.AppForm>
    );
  },
});

interface ResetPasswordFormProps {
  token: string;
}
const ResetPasswordForm: FC<ResetPasswordFormProps> = ({ token }) => {
  const hydrated = useHydrated();
  const resetPassword = resetPasswordMutation();

  const form = useAppForm({
    ...resetPasswordOpts,
    onSubmit: async ({ value }) => {
      try {
        await resetPassword.mutateAsync({ password: value.password, token });
      } catch {
        // Nothing to do: the error is kept in `resetPassword.error` and rendered below.
        // Catching also keeps TanStack Form from treating the submit as crashed.
      }
    },
  });

  const mfaRequired = !!resetPassword.data?.mfaRequired;

  const { fieldErrors, message } = describeAuthError(resetPassword.error, {
    mfaRequired: resetPassword.data?.mfaRequired,
  });

  return (
    <ResetPasswordFields
      // A successful reset that is waiting on a second factor has already
      // spent the token: keep the form (and its message) up, don't let it be
      // resubmitted into an invalid-token error.
      disabled={!hydrated || resetPassword.isPending || mfaRequired}
      fieldErrors={fieldErrors}
      form={form}
      message={message}
    />
  );
};

export { ResetPasswordForm };
