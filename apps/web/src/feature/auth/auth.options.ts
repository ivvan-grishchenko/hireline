import type {
  ForgotPasswordCooldownDto,
  ResetPasswordDto,
  ResetPasswordResultDto,
  SignInDto,
  SignInResultDto,
  SignUpDto,
} from '@hireline/contracts/auth';
import type { User } from '@hireline/contracts/user';
import type { CooldownQuery } from '@hooks/use-cooldown';

import { endpoints } from '@constants/endpoints';
import { emailSchema, passwordSchema, signInSchema, signUpSchema } from '@hireline/contracts/auth';
import { api } from '@lib/request';
import { formOptions } from '@tanstack/react-form-start';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { z } from 'zod';

import { getEmailVerificationCooldown, getMe } from './auth.function';

const meQueryOptions = queryOptions({
  queryFn: ({ signal }) => getMe({ signal }),
  queryKey: ['me'],
});
const emailVerificationCooldownOptions: CooldownQuery = {
  queryFn: ({ signal }) => getEmailVerificationCooldown({ signal }),
  queryKey: ['cooldown', 'email-verification'],
};
// Unlike the session-based verification cooldown, this one is keyed by the
// address typed into the form, so it is a factory: pass '' until the user
// has submitted an address, which keeps the query disabled.
const forgotPasswordCooldownOptions = (email: string): CooldownQuery => ({
  enabled: email !== '',
  queryFn: ({ signal }) =>
    api.post<ForgotPasswordCooldownDto>(
      endpoints.auth.forgotPassword.forgotCooldown,
      { email },
      {
        signal,
      },
    ),
  queryKey: ['cooldown', 'forgot-password', email],
});

const signInFormOpts = formOptions({
  defaultValues: {
    email: '',
    password: '',
  },
  validators: {
    onChange: signInSchema,
  },
});

const signUpFormDefaultValues: SignUpDto = {
  email: '',
  name: undefined,
  password: '',
};
const signUpFormOpts = formOptions({
  defaultValues: signUpFormDefaultValues,
  validators: {
    onChange: signUpSchema,
  },
});

const forgotPasswordOpts = formOptions({
  defaultValues: {
    email: '',
  },
  validators: { onChange: emailSchema },
});

const resetPasswordFormSchema = z
  .object({
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    password: passwordSchema,
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'], // attaches the error to this field
  });
const resetPasswordOpts = formOptions({
  defaultValues: {
    confirmPassword: '',
    password: '',
  },
  validators: { onChange: resetPasswordFormSchema },
});

const signInMutation = () => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (body: SignInDto) => api.post<SignInResultDto>(endpoints.auth.signIn, body),
    onSuccess: async (result) => {
      // TODO: properly process mfa requirement
      // A pending session isn't signed in anywhere yet: stay on the form
      // and let the caller show the second-factor step.
      if (result.mfaRequired) return;

      // The session cookie was just rotated: drop anything cached for the
      // previous (anonymous or different) user, and re-run route guards.
      queryClient.clear();
      await router.invalidate();
      await router.navigate({ to: '/' }); // or the `redirect` search param, if you use one
    },
  });
};

const signUpMutation = () => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (body: SignUpDto) => api.post<User>(endpoints.auth.signUp, body),
    onSuccess: async () => {
      // Registration starts a session, so drop anything cached for the previous
      // anonymous user and re-run route guards before heading to the index page.
      queryClient.clear();
      await router.invalidate();
      await router.navigate({ to: '/verify-email' });
    },
  });
};

const resendVerificationMutation = () => {
  return useMutation({
    mutationFn: () => api.post<void>(endpoints.auth.emailVerification.resend),
  });
};

const resetPasswordMutation = () => {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: ResetPasswordDto) =>
      api.post<ResetPasswordResultDto>(endpoints.auth.forgotPassword.reset, body),
    onSuccess: async (result) => {
      // TODO: properly process mfa requirement
      // A pending session isn't signed in anywhere yet: stay on the form
      // and let the caller show the second-factor step.
      if (result.mfaRequired) return;

      // The session cookie was just rotated: drop anything cached for the
      // previous (anonymous or different) user, and re-run route guards.
      queryClient.clear();
      await router.invalidate();
      await router.navigate({ to: '/' }); // or the `redirect` search param, if you use one
    },
  });
};

export {
  meQueryOptions,
  emailVerificationCooldownOptions,
  forgotPasswordCooldownOptions,
  signInFormOpts,
  signUpFormOpts,
  forgotPasswordOpts,
  resetPasswordOpts,
  signInMutation,
  signUpMutation,
  resendVerificationMutation,
  resetPasswordMutation,
};
