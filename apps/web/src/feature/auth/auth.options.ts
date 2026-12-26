import type { SignInDto, SignInResultDto, SignUpDto } from '@hireline/contracts/auth';
import type { User } from '@hireline/contracts/user';
import type { CooldownQuery } from '@hooks/use-cooldown';

import { endpoints } from '@constants/endpoints';
import { signInSchema, signUpSchema } from '@hireline/contracts/auth';
import { api } from '@lib/request';
import { formOptions } from '@tanstack/react-form-start';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';

import { getEmailVerificationCooldown, getMe } from './auth.function';

const meQueryOptions = queryOptions({
  queryFn: ({ signal }) => getMe({ signal }),
  queryKey: ['me'],
});
const emailVerificationCooldownOptions: CooldownQuery = {
  queryFn: ({ signal }) => getEmailVerificationCooldown({ signal }),
  queryKey: ['cooldown', 'email-verification'],
};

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
  validators: { onChange: signInSchema.pick({ email: true }) },
});

const signInMutation = () => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (body: SignInDto) => api.post<SignInResultDto>(endpoints.auth.signIn, body),
    onSuccess: async (result) => {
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

const forgotPasswordMutation = () => {
  const router = useRouter();

  return useMutation({
    mutationFn: (body: { email: string }) => api.post<void>(endpoints.auth.forgotPassword, body),
    onSuccess: async () => {
      // TODO: navigate to a proper route
      await router.navigate({ to: '/' });
    },
  });
};

export {
  meQueryOptions,
  emailVerificationCooldownOptions,
  signInFormOpts,
  signUpFormOpts,
  forgotPasswordOpts,
  signInMutation,
  signUpMutation,
  resendVerificationMutation,
  forgotPasswordMutation,
};
