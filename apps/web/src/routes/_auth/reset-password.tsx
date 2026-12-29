import { ResetPasswordForm } from '@components/auth/reset-password-form';
import { createFileRoute, redirect } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { z } from 'zod';

// Plain optional string (like verify-email): an empty `?token=` must reach
// beforeLoad's redirect, not fail search validation into a route error.
const searchSchema = z.object({
  token: z.string().optional(),
});

const RouteComponent = () => {
  const { token: searchToken } = Route.useSearch();
  const navigate = Route.useNavigate();

  // Keep the token the page was opened with even after it is stripped from
  // the URL below, so resetting is not interrupted by the search change.
  // The single-use credential must not sit in the address bar, history or
  // any referrer surface for the hour it stays valid.
  const [token] = useState(() => searchToken ?? '');

  useEffect(() => {
    if (!searchToken) return;

    void navigate({ replace: true, search: {} });
  }, [searchToken, navigate]);

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">Set a new password</h1>
      <p className="text-muted-foreground mt-3 text-base">
        Choose a new password for your account.
      </p>
      <div className="mt-8">
        <ResetPasswordForm token={token} />
      </div>
    </>
  );
};

const RightContent = () => (
  <>
    <h2 className="text-4xl leading-tight font-bold">Almost there. Pick a strong password.</h2>
    <p className="mt-4 text-lg">
      Your resumes and account details stay safe once you sign in again.
    </p>
  </>
);

export const Route = createFileRoute('/_auth/reset-password')({
  beforeLoad: ({ search }) => {
    if (!search.token) throw redirect({ replace: true, to: '/forgot-password' });
  },
  component: RouteComponent,
  staticData: { authRightSlot: RightContent },
  validateSearch: searchSchema,
});
