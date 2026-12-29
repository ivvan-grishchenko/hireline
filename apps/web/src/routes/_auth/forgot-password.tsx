import { ForgotPasswordForm } from '@components/auth/forgot-password-form';
import { createFileRoute } from '@tanstack/react-router';

const LeftContent = () => (
  <>
    <h1 className="text-4xl font-bold tracking-tight text-foreground">Forgot your password?</h1>
    <p className="text-muted-foreground mt-3 text-base">
      Enter your email and we'll send you a link to reset it.
    </p>
    <div className="mt-8">
      <ForgotPasswordForm />
    </div>
  </>
);

const RightContent = () => (
  <>
    <h2 className="text-4xl leading-tight font-bold">Get back to building your resume</h2>
    <p className="mt-4 text-lg text-muted-foreground">
      Reset links expire after one hour for your security
    </p>
  </>
);

export const Route = createFileRoute('/_auth/forgot-password')({
  staticData: { authLeftSlot: LeftContent, authRightSlot: RightContent },
});
