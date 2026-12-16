import type {
  EmailVerificationCooldownResponseDto,
  EmailVerificationResultDto,
} from '@hireline/contracts/auth';
import type { User } from '@hireline/contracts/user';

import { endpoints } from '@constants/endpoints';
import { verificationTokenSchema } from '@hireline/contracts/auth';
import { api } from '@lib/request';
import { createServerFn } from '@tanstack/react-start';

const getMe = createServerFn({ method: 'GET' }).handler(() => api.get<User>(endpoints.auth.me));

const getEmailVerificationCooldown = createServerFn({ method: 'GET' }).handler(() =>
  api.get<EmailVerificationCooldownResponseDto>(endpoints.auth.emailVerification.resendCooldown),
);

const postVerifyEmail = createServerFn({ method: 'POST' })
  .validator(verificationTokenSchema)
  .handler(({ data }) =>
    api.post<EmailVerificationResultDto>(endpoints.auth.emailVerification.verify, data),
  );

export { getMe, getEmailVerificationCooldown, postVerifyEmail };
