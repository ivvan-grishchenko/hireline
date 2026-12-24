import type { FC } from "react";

import { Alert, AlertDescription, AlertTitle } from "@components/ui/alert";
import { Badge } from "@components/ui/badge";
import { Button } from "@components/ui/button";
import { describeAuthError } from "@feature/auth/auth.errors";
import {
  emailVerificationCooldownOptions,
  resendVerificationMutation,
} from "@feature/auth/auth.options";
import { formatCountdown, useCooldown } from "@hooks/use-cooldown";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AlertCircleIcon, MailIcon } from "lucide-react";
import { useCallback } from "react";

interface TokenlessFlowProps {
  email: string;
}

const TokenlessFlow: FC<TokenlessFlowProps> = ({ email }) => {
  const queryClient = useQueryClient();

  const resend = resendVerificationMutation();

  const {
    secondsLeft,
    isError: isCooldownError,
    isPending: isCooldownPending,
  } = useCooldown(emailVerificationCooldownOptions);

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
        disabled={isCooldownPending || isCooldownError || secondsLeft > 0}
        loading={resend.isPending}
        onClick={handleOnClick}
      >
        {resend.isPending
          ? "Sending verification email"
          : secondsLeft > 0
            ? `Resend verification email in ${formatCountdown(secondsLeft)}`
            : "Resend verification email"}
      </Button>
      {secondsLeft > 0 && (
        <span aria-live="polite" className="sr-only" role="status">
          You can resend in {formatCountdown(secondsLeft)}
        </span>
      )}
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

export { TokenlessFlow };
