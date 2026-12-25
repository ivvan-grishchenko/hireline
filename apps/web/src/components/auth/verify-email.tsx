import { Alert, AlertDescription, AlertTitle } from "@components/ui/alert";
import { Button, buttonVariants } from "@components/ui/button";
import { Skeleton as SkeletonUi } from "@components/ui/skeleton";
import { meQueryOptions } from "@feature/auth/auth.options";
import { ApiError } from "@lib/request";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AlertCircleIcon } from "lucide-react";
import type { FC } from "react";
import { useCallback } from "react";

import { TokenFlow } from "./verify-token-flow";
import { TokenlessFlow } from "./verify-tokenless-flow";

const Skeleton = () => (
  <div aria-busy="true" className="flex flex-col items-start justify-start gap-5" role="status">
    <span className="sr-only">Loading your account…</span>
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

interface VerifyEmailProps {
  token?: string;
}

export const VerifyEmail: FC<VerifyEmailProps> = ({ token }) => {
  const me = useQuery(meQueryOptions);
  const isSignedIn = !!me.data?.email;
  const { refetch: refetchMe } = me;

  const handleRetry = useCallback(async () => await refetchMe(), [refetchMe]);

  if (token) return <TokenFlow email={me.data?.email} isSignedIn={isSignedIn} token={token} />;

  // The tokenless flow needs a session (resend/cooldown are authenticated), so gate here.
  if (me.isLoading) return <Skeleton />;

  if (me.isError || !me.data?.email) {
    // 401 (or an email-less 200) means signed out; anything else is retryable.
    const signedOut = !me.isError || (me.error instanceof ApiError && me.error.status === 401);

    return signedOut ? (
      <div className="flex flex-col gap-3">
        <Alert>
          <AlertCircleIcon />
          <AlertTitle>You're signed out</AlertTitle>
          <AlertDescription>Sign in to check on your verification.</AlertDescription>
        </Alert>
        <Link to="/sign-in" className={buttonVariants({ variant: "outline" })}>
          Go to sign in
        </Link>
      </div>
    ) : (
      <div className="flex flex-col gap-3">
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Failed to load your account</AlertTitle>
          <AlertDescription>
            Something went wrong on our side. Try again in a moment.
          </AlertDescription>
        </Alert>
        <Button variant="outline" onClick={handleRetry}>
          Try again
        </Button>
      </div>
    );
  }

  if (me.data.emailVerified) {
    return (
      <div className="flex flex-col items-start justify-start gap-5">
        <div className="flex w-full flex-col gap-3">
          <h2 className="text-foreground text-4xl font-bold">Email verified</h2>
          <p className="text-muted-foreground text-base">{me.data.email} is confirmed.</p>
        </div>
        <Link to="/" className={buttonVariants({ className: "w-full" })}>
          Continue to Hireline
        </Link>
      </div>
    );
  }

  return <TokenlessFlow email={me.data.email} />;
};
