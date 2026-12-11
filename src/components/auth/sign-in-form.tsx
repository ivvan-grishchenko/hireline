import type { AuthFormState } from '@feature/auth/auth.errors';
import type { SubmitEvent } from 'react';

import { describeAuthError } from '@feature/auth/auth.errors';
import { signInFormOpts, signInMutation } from '@feature/auth/auth.options';
import { useAppForm, withForm } from '@hooks/use-app-form';
import { useHydrated } from '@tanstack/react-router';
import { useCallback } from 'react';

type FieldProps = AuthFormState & {
  disabled: boolean;
};

const defaultProps: FieldProps = {
  disabled: false,
  fieldErrors: {},
  message: undefined,
};

const passwordLabel = (
  <span className="flex w-full items-center justify-between">
    Password
    <a className="text-primary text-sm font-normal" href="/reset-password">
      Forgot password?
    </a>
  </span>
);

const SignInFields = withForm({
  ...signInFormOpts,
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

            <form.AppField name="email">
              {(field) => (
                <field.TextField
                  autoComplete="username"
                  disabled={disabled}
                  error={fieldErrors['email']}
                  id="email"
                  label="Email"
                  placeholder="you@example.com"
                  type="email"
                />
              )}
            </form.AppField>

            <form.AppField name="password">
              {(field) => (
                <field.PasswordField
                  autoComplete="current-password"
                  disabled={disabled}
                  error={fieldErrors['password']}
                  id="password"
                  label={passwordLabel}
                  placeholder="Enter your password"
                />
              )}
            </form.AppField>

            <form.AppField name="remember">
              {(field) => (
                <field.CheckboxField disabled={disabled} id="remember" label="Keep me signed in" />
              )}
            </form.AppField>

            <form.SubmitButton disabled={disabled}>Sign in</form.SubmitButton>
          </div>
        </form>
      </form.AppForm>
    );
  },
});

const SignInForm = () => {
  const hydrated = useHydrated();
  const signIn = signInMutation();

  const form = useAppForm({
    ...signInFormOpts,
    onSubmit: async ({ value }) => {
      try {
        // `remember` isn't sent: the sign-in endpoint only takes email and password
        await signIn.mutateAsync({ email: value.email, password: value.password });
      } catch {
        // Nothing to do: the error is kept in `signIn.error` and rendered below.
        // Catching also keeps TanStack Form from treating the submit as crashed.
      }
    },
  });

  const { fieldErrors, message } = describeAuthError(signIn.error, {
    invalidCredentialsMessage: 'Invalid email or password.',
    mfaRequired: signIn.data?.mfaRequired,
  });

  return (
    <SignInFields
      disabled={!hydrated || signIn.isPending}
      fieldErrors={fieldErrors}
      form={form}
      message={message}
    />
  );
};

export { SignInForm };
