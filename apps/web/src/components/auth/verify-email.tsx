import type { LatticeStatus } from "@components/ui/loader/loader.type";
import type { FC } from "react";

import { Alert, AlertDescription, AlertTitle } from "@components/ui/alert";
import { Badge } from "@components/ui/badge";
import { Button, buttonVariants } from "@components/ui/button";
import { Loader } from "@components/ui/loader/loader";
import { Skeleton as SkeletonUi } from "@components/ui/skeleton";
import { describeAuthError } from "@feature/auth/auth.errors";
import { postVerifyEmail } from "@feature/auth/auth.function";
import {
  emailVerificationCooldownOptions,
  meQueryOptions,
  resendVerificationMutation,
} from "@feature/auth/auth.options";
import { formatCountdown, useCooldown } from "@hooks/use-cooldown";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useRouter, useSearch } from "@tanstack/react-router";
import { AlertCircleIcon, MailIcon } from "lucide-react";
import { useCallback, useEffect, useMemo } from "react";

import { Route } from "../../routes/_auth/verify-email";

interface TokenlessFlowProps {
  email: string;
}
interface TokenFlowProps {
  email: string;
  token: string;
}
interface Texts {
  bottomText: string;
  buttonText: string;
  description: string;
  title: string;
}

const verifyLinkExpiredMessage =
  "Verification links are single-use and expire - request a new one below.";

const TokenFlow: FC<TokenFlowProps> = ({ email, token }) => {
  const queryClient = useQueryClient();
  const verify = useMutation({
    mutationFn: () => postVerifyEmail({ data: { token } }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: meQueryOptions.queryKey }),
    retry: false,
  });
  const { mutate: verifyEmail } = verify;
  const resend = resendVerificationMutation();
  const router = useRouter();

  const status: LatticeStatus = verify.isSuccess
    ? "done"
    : verify.isError || !token
      ? "error"
      : "working";

  const { secondsLeft, isPending: isCooldownPending } = useCooldown(
    emailVerificationCooldownOptions,
  );
  const isCoolingDown = status === "error" && secondsLeft > 0;
  const isDisabled =
    status === "working" ||
    (status === "error" && (isCooldownPending || isCoolingDown || resend.isPending));
  const isLoading = status === "working" || resend.isPending;

  const texts: Record<LatticeStatus, Texts> = useMemo(
    () => ({
      done: {
        bottomText:
          "If you opened this from your email app, you can close that tab and return to Hireline",
        buttonText: "Continue to Hireline",
        description: `${email} is confirmed. You're signed in - your resume is waiting`,
        title: "Email verified",
      },
      error: {
        bottomText:
          "Resending sends a new link to your account email and needs you to be signed in. If you;re signed out, sign in first.",
        buttonText: "Resend verification email",
        description:
          "That link can't be used anymore. Request a fresh one and we'll email it to you.",
        title: "This link has expired",
      },
      working: {
        bottomText: "Don't close this tab - we'll bring you back to Hireline as soon as it's done.",
        buttonText: "Verifying...",
        description: `Hold on while we confirm ${email}. This usually takes a second`,
        title: "Verifying your email...",
      },
    }),
    [email],
  );
  const buttonLabel = resend.isPending
    ? "Sending verification email"
    : isCoolingDown
      ? `Resend verification email in ${formatCountdown(secondsLeft)}s`
      : texts[status].buttonText;

  const handleOnClick = useCallback(() => {
    if (verify.isSuccess) {
      void router.navigate({ to: "/" });
      return;
    }

    resend.mutate(undefined, {
      onSettled: () => {
        // Success or 429: ask the server how long is left and restart the countdown from that.
        void queryClient.invalidateQueries({ queryKey: emailVerificationCooldownOptions.queryKey });
      },
    });
  }, [verify.isSuccess, router, resend, queryClient]);

  useEffect(() => {
    if (!token) return;

    verifyEmail();
  }, [token, verifyEmail]);

  return (
    <div className="flex flex-col items-start justify-start gap-5">
      <div className="flex w-full flex-col gap-3">
        <Loader status={status} />
        <h2 className="text-foreground text-4xl font-bold">{texts[status].title}</h2>
        <p className="text-muted-foreground text-base">{texts[status].description}</p>
      </div>
      {verify.isError && (
        <Alert className="w-full" variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Invalid or expired link.</AlertTitle>
          <AlertDescription>
            {describeAuthError(verify.error, { verifyLinkExpiredMessage }).message}
          </AlertDescription>
        </Alert>
      )}
      <Button className="w-full" disabled={isDisabled} loading={isLoading} onClick={handleOnClick}>
        {buttonLabel}
      </Button>
      <p className="text-muted-foreground text-sm">{texts[status].bottomText}</p>
      <div className="flex w-full flex-row justify-center gap-2">
        <p className="text-muted-foreground text-sm">Wrong inbox?</p>
        <Link className="text-primary text-sm" to="/sign-in">
          Back to sign in
        </Link>
      </div>
    </div>
  );
};

const TokenlessFlow: FC<TokenlessFlowProps> = ({ email }) => {
  const queryClient = useQueryClient();
  const resend = resendVerificationMutation();
  const { secondsLeft, isPending: isCooldownPending } = useCooldown(
    emailVerificationCooldownOptions,
  );

  const handleOnClick = useCallback(() => {
    resend.mutate(undefined, {
      onSettled: () => {
        // Success or 429: ask the server how long is left and restart the countdown from that.
        void queryClient.invalidateQueries({ queryKey: emailVerificationCooldownOptions.queryKey });
      },
    });
  }, [resend, queryClient]);

  return (
    <div className="flex flex-col items-start justify-start gap-5">
      <div className="gap-3">
        <h2 className="text-foreground text-4xl font-bold">Check your inbox</h2>
        <p className="text-muted-foreground text-base">
          We sent a verification link to the address below. Open it on this device to finish signing
          up.
        </p>
      </div>
      {resend.isError && (
        <Alert className="w-full" variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Couldn't resend the verification email</AlertTitle>
          <AlertDescription>
            {
              describeAuthError(resend.error, {
                conflictMessage: "This email address is already verified",
              }).message
            }
          </AlertDescription>
        </Alert>
      )}
      <div className="border-border flex h-17 w-full flex-row items-center justify-between rounded-4xl border px-4 py-3">
        <div className="flex flex-row items-center gap-2">
          <MailIcon className="text-primary" />
          <div className="flex-col">
            <p className="text-foreground text-sm font-medium">{email}</p>
            <p className="text-muted-foreground text-sm">Waiting for confirmation</p>
          </div>
        </div>
        <Badge className="text-secondary-foreground text-xs" variant="outline">
          Pending
        </Badge>
      </div>
      <Button
        className="w-full tabular-nums"
        disabled={isCooldownPending || secondsLeft > 0}
        loading={resend.isPending}
        onClick={handleOnClick}
      >
        {resend.isPending
          ? "Sending verification email"
          : secondsLeft > 0
            ? `Resend verification email in ${formatCountdown(secondsLeft)}s`
            : "Resend verification email"}
      </Button>
      <p className="text-muted-foreground text-sm">
        Didn't get it? Check spam or promotions, wait a minute, then resend.
      </p>
      <div className="flex w-full flex-row justify-center gap-2">
        <p className="text-muted-foreground text-sm">Wrong inbox?</p>
        <Link className="text-primary text-sm" to="/sign-in">
          Back to sign in
        </Link>
      </div>
    </div>
  );
};

const Skeleton = () => (
  <div className="flex flex-col items-start justify-start gap-5">
    <div className="flex w-full flex-col gap-3">
      <SkeletonUi className="h-6 w-2/3" />
      <SkeletonUi className="h-4 w-full" />
    </div>
    <SkeletonUi className="h-17 w-full" />
    <SkeletonUi className="h-9 w-full" />
    <SkeletonUi className="h-6 w-full" />
    <SkeletonUi className="h-6 w-full" />
  </div>
);

export const VerifyEmail = () => {
  const { token } = useSearch({ from: Route.id });
  const { data, isError, isLoading } = useQuery(meQueryOptions);

  if (isLoading) return <Skeleton />;

  if (isError || !data?.email)
    return (
      <div className="flex flex-col gap-3">
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Failed to load the user</AlertTitle>
          <AlertDescription>Sign up and come back here later.</AlertDescription>
        </Alert>
        <Link to="/sign-up" className={buttonVariants({ variant: "outline" })}>
          Return to sign up
        </Link>
      </div>
    );

  return !token ? (
    <TokenlessFlow email={data.email} />
  ) : (
    <TokenFlow email={data.email} token={token} />
  );
};
