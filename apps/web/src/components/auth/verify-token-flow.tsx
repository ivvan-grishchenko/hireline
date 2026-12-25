import type { LatticeStatus } from "@components/ui/loader/loader.type";
import type { FC } from "react";

import { Alert, AlertDescription, AlertTitle } from "@components/ui/alert";
import { Button, buttonVariants } from "@components/ui/button";
import { Loader } from "@components/ui/loader/loader";
import { describeAuthError } from "@feature/auth/auth.errors";
import { postVerifyEmail } from "@feature/auth/auth.function";
import {
  emailVerificationCooldownOptions,
  meQueryOptions,
  resendVerificationMutation,
} from "@feature/auth/auth.options";
import { formatCountdown, useCooldown } from "@hooks/use-cooldown";
import { ApiError } from "@lib/request";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useRouter } from "@tanstack/react-router";
import { AlertCircleIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef } from "react";

import { CooldownLiveRegion } from "./cooldown-live-region";

interface TokenFlowProps {
  /** From /auth/me when a session exists; the verify result's email wins once it lands. */
  email?: string;
  /** Only decides the resend affordance — the token itself is verified either way. */
  isSignedIn: boolean;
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

const TokenFlow: FC<TokenFlowProps> = ({ email, token, isSignedIn }) => {
  const queryClient = useQueryClient();
  const router = useRouter();

  const verify = useMutation({
    mutationFn: () => postVerifyEmail({ data: { token } }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: meQueryOptions.queryKey }),
    retry: false,
  });
  const { mutate: verifyEmail } = verify;
  // The verify endpoint is public and returns the address — don't depend on /auth/me for copy.
  const displayEmail = verify.data?.email ?? email;
  const status: LatticeStatus = verify.isSuccess
    ? "done"
    : verify.isError || !token
      ? "error"
      : "working";
  // A 400 means the token itself is dead; anything else may succeed on a retry.
  const isDeadTokenError =
    verify.isError && verify.error instanceof ApiError && verify.error.status === 400;
  const isTransientError = verify.isError && !isDeadTokenError;

  const resend = resendVerificationMutation();

  // Cooldown/resend are authenticated and only shown on the error state:
  // signed out there is nothing to count down, and working/done never show it.
  const {
    secondsLeft,
    isError: isCooldownError,
    isPending: isCooldownPending,
    refetch: refetchCooldown,
  } = useCooldown({
    ...emailVerificationCooldownOptions,
    enabled: isSignedIn && status === "error",
  });

  const handleRetryCooldown = useCallback(() => {
    refetchCooldown();
  }, [refetchCooldown]);

  const isCoolingDown = status === "error" && !isTransientError && secondsLeft > 0;
  const isDisabled =
    status === "working" ||
    (status === "error" &&
      !isTransientError &&
      isSignedIn &&
      (isCooldownPending || isCooldownError || isCoolingDown || resend.isPending));
  const isLoading = status === "working" || resend.isPending;

  const texts: Record<LatticeStatus, Texts> = useMemo(
    () => ({
      done: {
        bottomText:
          "If you opened this from your email app, you can close that tab and return to Hireline",
        // Verifying creates no session, so a signed-out success still needs sign-in.
        buttonText: isSignedIn ? "Continue to Hireline" : "Go to sign in",
        description: displayEmail
          ? `${displayEmail} is confirmed.${isSignedIn ? " You're signed in - your resume is waiting" : ""}`
          : "Your email is confirmed.",
        title: "Email verified",
      },
      error: isTransientError
        ? {
            bottomText: "You can try verifying with the same link again.",
            buttonText: "Try verifying again",
            description:
              "Something went wrong while verifying your email. Please try again in a moment.",
            title: "Couldn't verify your email",
          }
        : {
            bottomText: isSignedIn
              ? "Resending sends a new link to your account email."
              : "You're signed out. Sign in, then request a fresh verification link.",
            buttonText: "Resend verification email",
            description:
              "That link can't be used anymore. Request a fresh one and we'll email it to you.",
            title: "This link has expired",
          },
      working: {
        bottomText: "Don't close this tab - we'll bring you back to Hireline as soon as it's done.",
        buttonText: "Verifying...",
        description: displayEmail
          ? `Hold on while we confirm ${displayEmail}. This usually takes a second`
          : "Hold on while we confirm your email. This usually takes a second",
        title: "Verifying your email...",
      },
    }),
    [displayEmail, isSignedIn, isTransientError],
  );
  const buttonLabel = resend.isPending
    ? "Sending verification email"
    : isCoolingDown
      ? `Resend verification email in ${formatCountdown(secondsLeft)}`
      : texts[status].buttonText;

  const handleOnClick = useCallback(() => {
    if (verify.isSuccess) {
      void router.navigate({ to: isSignedIn ? "/" : "/sign-in" });
      return;
    }

    if (isTransientError) {
      // Intentional re-POST of the same token: the failure may be transient.
      verifyEmail();
      return;
    }

    resend.mutate(undefined, {
      onSettled: () => {
        // Success or 429: ask the server how long is left and restart the countdown from that.
        void queryClient.invalidateQueries({ queryKey: emailVerificationCooldownOptions.queryKey });
      },
    });
  }, [verify.isSuccess, isSignedIn, isTransientError, verifyEmail, router, resend, queryClient]);

  // The token is single-use and burned by the first POST: fire at most once per
  // token however often this remounts/re-renders. The click handler's retry
  // after a transient failure goes through handleOnClick, not this effect.
  const startedForToken = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!token || startedForToken.current === token) return;

    startedForToken.current = token;
    verifyEmail();
  }, [token, verifyEmail]);

  return (
    <div className="flex flex-col items-start justify-start gap-5">
      <div className="flex w-full flex-col gap-3">
        <Loader
          status={status}
          label="Verifying your email"
          doneLabel="Verified"
          errorLabel="Verification failed"
        />
        <h2 className="text-foreground text-4xl font-bold">{texts[status].title}</h2>
        <p className="text-muted-foreground text-base">{texts[status].description}</p>
      </div>
      {verify.isError && (
        <Alert className="w-full" variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>
            {isTransientError ? "Couldn't verify your email" : "Invalid or expired link."}
          </AlertTitle>
          <AlertDescription>
            {
              describeAuthError(verify.error, isTransientError ? {} : { verifyLinkExpiredMessage })
                .message
            }
          </AlertDescription>
        </Alert>
      )}
      {resend.isError && (
        <Alert className="w-full" variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Couldn't resend the verification email</AlertTitle>
          <AlertDescription>
            {
              describeAuthError(resend.error, {
                conflictMessage: "This email address is already verified",
                invalidCredentialsMessage:
                  "You're signed out. Sign in, then request a fresh verification link.",
              }).message
            }
          </AlertDescription>
        </Alert>
      )}
      {status === "error" && !isTransientError && !isSignedIn ? (
        <Link to="/sign-in" className={buttonVariants({ className: "w-full" })}>
          Sign in to resend verification
        </Link>
      ) : (
        <Button
          className="w-full"
          disabled={isDisabled}
          loading={isLoading}
          onClick={handleOnClick}
        >
          {buttonLabel}
        </Button>
      )}
      {isCooldownError && status === "error" && !isTransientError && isSignedIn && (
        <Button className="w-full" variant="outline" onClick={handleRetryCooldown}>
          Retry checking resend timing
        </Button>
      )}
      {isCoolingDown && <CooldownLiveRegion secondsLeft={secondsLeft} />}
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

export { TokenFlow };
