import { VerifyEmail } from '@components/auth/verify-email';
import { Alert, AlertDescription, AlertTitle } from '@components/ui/alert';
import { Button } from '@components/ui/button';
import { Card, CardContent, CardHeader } from '@components/ui/card';
import { meQueryOptions } from '@feature/auth/auth.options';
import { ApiError } from '@lib/request';
import { useQueryClient } from '@tanstack/react-query';
import { createFileRoute, useRouter } from '@tanstack/react-router';
import { AlertCircleIcon, CircleCheckIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { z } from 'zod';

const searchSchema = z.object({
  token: z.string().optional(),
});

const rightContent: { description: string; title: string }[] = [
  {
    description: 'Only someone with access to this inbox can finish signing up',
    title: 'Your account is protected',
  },
  {
    description: 'Everything Hireline offers opens up once the address is confirmed',
    title: 'Templates and PDF export unlock',
  },
  {
    description: 'Password resets and sign-in links go to this address',
    title: 'Recover your account by email',
  },
];

const RightContent = () => (
  <>
    <>
      <h2 className="text-4xl leading-tight font-bold">One last step, then you're in</h2>
      <p className="mt-4 text-lg">
        Confirm your email to protect your account and start building your resume
      </p>
    </>
    <div className="mt-10">
      <Card>
        <CardHeader>What happens next</CardHeader>
        <CardContent>
          {rightContent.map(({ description, title }) => (
            <div key={title} className="flex flex-row items-center gap-3">
              <CircleCheckIcon className="text-primary" />
              <div className="flex-col gap-0.5">
                <p className="font-semibold">{title}</p>
                <p>{description}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  </>
);

const VerifyEmailRoute = () => {
  const { token: searchToken } = Route.useSearch();
  const navigate = Route.useNavigate();

  // Keep the token the page was opened with even after it is stripped from the
  // URL below, so verification is not interrupted by the search change.
  const [token] = useState(() => searchToken);

  useEffect(() => {
    if (!searchToken) return;

    void navigate({ replace: true, search: {} });
  }, [searchToken, navigate]);

  return <VerifyEmail token={token} />;
};

const VerifyEmailErrorComponent = () => {
  const router = useRouter();
  const queryClient = useQueryClient();

  const handleRetry = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: meQueryOptions.queryKey });
    await router.invalidate();
  }, [queryClient, router]);

  return (
    <div className="flex flex-col gap-3">
      <Alert variant="destructive">
        <AlertCircleIcon />
        <AlertTitle>Failed to load your account</AlertTitle>
        <AlertDescription>
          Something went wrong on our side. Try again in a moment.
        </AlertDescription>
      </Alert>
      {/* oxlint-disable-next-line react-perf/jsx-no-new-function-as-prop */}
      <Button variant="outline" onClick={() => void handleRetry()}>
        Try again
      </Button>
    </div>
  );
};

export const Route = createFileRoute('/_auth/verify-email')({
  component: VerifyEmailRoute,
  errorComponent: VerifyEmailErrorComponent,
  loader: async ({ context }) => {
    try {
      await context.queryClient.query(meQueryOptions);
    } catch (error) {
      // A 401 is the normal signed-out state the component renders; anything
      // else is a real load failure and belongs in the errorComponent.
      if (!(error instanceof ApiError && error.status === 401)) throw error;
    }
  },
  staticData: { authRightSlot: RightContent },
  validateSearch: searchSchema,
});
