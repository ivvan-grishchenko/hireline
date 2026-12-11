import type { AuthFormState } from '@feature/auth/auth.errors';
import type { SubmitEvent } from 'react';

import { describeAuthError } from '@feature/auth/auth.errors';
import { signUpFormOpts, signUpMutation } from '@feature/auth/auth.options';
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

const SignUpFields = withForm({
  ...signUpFormOpts,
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

            <form.AppField name="name">
              {(field) => (
                <field.TextField
                  autoComplete="name"
                  disabled={disabled}
                  error={fieldErrors['name']}
                  id="name"
                  label="Full name"
                  placeholder="Your full name"
                />
              )}
            </form.AppField>

            <form.AppField name="email">
              {(field) => (
                <field.TextField
                  autoComplete="email"
                  disabled={disabled}
                  error={fieldErrors['email']}
                  id="sign-up-email"
                  label="Email"
                  placeholder="you@example.com"
                  type="email"
                />
              )}
            </form.AppField>

            <form.AppField name="password">
              {(field) => (
                <field.PasswordField
                  autoComplete="new-password"
                  disabled={disabled}
                  error={fieldErrors['password']}
                  hint="Use at least 8 characters."
                  id="sign-up-password"
                  label="Password"
                  placeholder="Create a password"
                />
              )}
            </form.AppField>

            <form.SubmitButton disabled={disabled}>Create account</form.SubmitButton>
          </div>
        </form>
      </form.AppForm>
    );
  },
});

const SignUpForm = () => {
  const hydrated = useHydrated();
  const signUp = signUpMutation();

  const form = useAppForm({
    ...signUpFormOpts,
    onSubmit: async ({ value }) => {
      try {
        // `name` isn't sent: the sign-up endpoint only takes email and password
        await signUp.mutateAsync({ email: value.email, password: value.password });
      } catch {
        // Nothing to do: the error is kept in `signUp.error` and rendered below.
        // Catching also keeps TanStack Form from treating the submit as crashed.
      }
    },
  });

  const { fieldErrors, message } = describeAuthError(signUp.error, {
    conflictMessage: 'An account with this email already exists. Try signing in instead.',
  });

  return (
    <SignUpFields
      disabled={!hydrated || signUp.isPending}
      fieldErrors={fieldErrors}
      form={form}
      message={message}
    />
  );
};

export { SignUpForm };
