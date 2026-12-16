import type { AuthFormState } from "@feature/auth/auth.errors";

import { describeAuthError } from "@feature/auth/auth.errors";
import { forgotPasswordMutation, forgotPasswordOpts } from "@feature/auth/auth.options";
import { useAppForm, withForm } from "@hooks/use-app-form";
import { useHydrated } from "@tanstack/react-router";
import { type SubmitEvent, useCallback } from "react";

type FieldProps = AuthFormState & {
  disabled: boolean;
};

const defaultProps: FieldProps = {
  disabled: false,
  fieldErrors: {},
  message: undefined,
};

const ForgotPasswordFields = withForm({
  ...forgotPasswordOpts,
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

            <form.SubmitButton disabled={disabled}>Send reset link</form.SubmitButton>
          </div>
        </form>
      </form.AppForm>
    );
  },
});

export const ForgotPasswordForm = () => {
  const hydrated = useHydrated();
  const forgotPassword = forgotPasswordMutation();

  const form = useAppForm({
    ...forgotPasswordOpts,
    onSubmit: async ({ value }) => {
      try {
        await forgotPassword.mutateAsync(value);
      } catch {
        // Nothing to do: the error is kept in `signIn.error` and rendered below.
        // Catching also keeps TanStack Form from treating the submit as crashed.
      }
    },
  });

  const { fieldErrors, message } = describeAuthError(forgotPassword.error);

  return (
    <ForgotPasswordFields
      disabled={!hydrated || forgotPassword.isPending}
      fieldErrors={fieldErrors}
      form={form}
      message={message}
    />
  );
};
