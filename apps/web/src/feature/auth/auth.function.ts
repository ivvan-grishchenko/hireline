import type {
  EmailVerificationCooldownResponseDto,
  EmailVerificationResultDto,
} from "@hireline/contracts/auth";
import type { User } from "@hireline/contracts/user";

import { endpoints } from "@constants/endpoints";
import { verificationTokenSchema } from "@hireline/contracts/auth";
import { api } from "@lib/request";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

const getMe = createServerFn({ method: "GET" }).handler(() => {
  const { signal } = getRequest();

  return api.get<User>(endpoints.auth.me, { signal });
});

const getEmailVerificationCooldown = createServerFn({ method: "GET" }).handler(() => {
  const { signal } = getRequest();

  return api.get<EmailVerificationCooldownResponseDto>(
    endpoints.auth.emailVerification.resendCooldown,
    { signal },
  );
});

const postVerifyEmail = createServerFn({ method: "POST" })
  .validator(verificationTokenSchema)
  .handler(({ data }) => {
    const { signal } = getRequest();

    return api.post<EmailVerificationResultDto>(endpoints.auth.emailVerification.verify, data, {
      signal,
    });
  });

export { getMe, getEmailVerificationCooldown, postVerifyEmail };
