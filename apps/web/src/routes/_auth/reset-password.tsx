import { ResetPasswordForm } from '@components/auth/reset-password-form';
import { resetPasswordSchema } from '@hireline/contracts/auth';
import { createFileRoute, redirect } from '@tanstack/react-router';
import { z } from 'zod';

const searchSchema = z.object({
  token: resetPasswordSchema.shape.token.catch(''),
});

const RouteComponent = () => {
  const search = Route.useSearch();

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">Set a new password</h1>
      <p className="text-muted-foreground mt-3 text-base">
        Choose a new password for your account.
      </p>
      <div className="mt-8">
        <ResetPasswordForm token={search.token} />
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
