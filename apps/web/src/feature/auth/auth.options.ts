import type { SignInDto, SignInResultDto, SignUpDto } from '@hireline/contracts/auth';
import type { User } from '@hireline/contracts/user';

import { endpoints } from '@constants/endpoints';
import { signInSchema, signUpSchema } from '@hireline/contracts/auth';
import { api } from '@lib/request';
import { formOptions } from '@tanstack/react-form-start';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { z } from 'zod';

const signInFormOpts = formOptions({
  defaultValues: {
    email: '',
    password: '',
    remember: false,
  },
  validators: {
    onChange: signInSchema.extend({ remember: z.boolean() }),
  },
});

const signUpFormOpts = formOptions({
  defaultValues: {
    email: '',
    name: '',
    password: '',
  },
  validators: {
    onChange: signUpSchema.extend({ name: z.string() }),
  },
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
      await router.navigate({ to: '/' });
    },
  });
};

export { signInFormOpts, signUpFormOpts, signInMutation, signUpMutation };
