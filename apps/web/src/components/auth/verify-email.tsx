import type { FC } from 'react';

import { Badge } from '@components/ui/badge';
import { Button } from '@components/ui/button';
import { Loader } from '@components/ui/loader/loader';
import { Link, useSearch } from '@tanstack/react-router';
import { MailIcon } from 'lucide-react';

import { Route } from '../../routes/_auth/verify-email';

const TokenFlow: FC = () => (
  <div className="flex flex-col items-start justify-start gap-5">
    <div className="flex w-full flex-col gap-3">
      <Loader />
      <h2 className="text-foreground text-4xl font-bold">Verifying your email...</h2>
      <p className="text-muted-foreground text-base">
        Hold on while we confirm email. This usually takes a second
      </p>
    </div>
    <Button className="w-full" loading>
      Verifying
    </Button>
    <p className="text-muted-foreground text-sm">
      Don't close this tab - we'll bring you back to Hireline as soon as it's done
    </p>
    <div className="flex w-full flex-row justify-center gap-2">
      <p className="text-muted-foreground text-sm">Wrong inbox?</p>
      <Link className="text-primary text-sm" to="/sign-in">
        Back to sign in
      </Link>
    </div>
  </div>
);

const TokenlessFlow: FC = () => {
  return (
    <div className="flex flex-col items-start justify-start gap-5">
      <div className="gap-3">
        <h2 className="text-foreground text-4xl font-bold">Check your inbox</h2>
        <p className="text-muted-foreground text-base">
          We sent a verification link to the address below. Open it on this device to finish signing
          up.
        </p>
      </div>
      <div className="border-border flex h-17 w-full flex-row items-center justify-between rounded-4xl border px-4 py-3">
        <div className="flex flex-row items-center gap-2">
          <MailIcon className="text-primary" />
          <div className="flex-col">
            <p className="text-foreground text-sm font-medium">email</p>
            <p className="text-muted-foreground text-sm">Waiting for confirmation</p>
          </div>
        </div>
        <Badge className="text-secondary-foreground text-xs" variant="outline">
          Pending
        </Badge>
      </div>
      <Button className="w-full">Resend verification email</Button>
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

export const VerifyEmail = () => {
  const { token } = useSearch({ from: Route.id });

  return !token ? <TokenlessFlow /> : <TokenFlow />;
};
