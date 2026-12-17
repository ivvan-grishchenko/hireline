import type { AuthFormState } from "@feature/auth/auth.errors";
import type { SubmitEvent } from "react";

import { describeAuthError } from "@feature/auth/auth.errors";
import { signInFormOpts, signInMutation } from "@feature/auth/auth.options";
import { useAppForm, withForm } from "@hooks/use-app-form";
import { Link, useHydrated } from "@tanstack/react-router";
import { useCallback } from "react";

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
    {/* TODO: real link to forgot password page */}
    <Link className="text-primary text-sm font-normal" to="/verify-email">
      Forgot password?
    </Link>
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
                  error={fieldErrors["email"]}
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
                  error={fieldErrors["password"]}
                  id="password"
                  label={passwordLabel}
                  placeholder="Enter your password"
                />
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
        await signIn.mutateAsync({ email: value.email, password: value.password });
      } catch {
        // Nothing to do: the error is kept in `signIn.error` and rendered below.
        // Catching also keeps TanStack Form from treating the submit as crashed.
      }
    },
  });

  const { fieldErrors, message } = describeAuthError(signIn.error, {
    invalidCredentialsMessage: "Invalid email or password.",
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
