import { AuthShell } from '@components/auth/auth-shell';
import { SignInForm } from '@components/auth/sign-in-form';
import { Link, createFileRoute } from '@tanstack/react-router';

const SignInPage = () => {
  return (
    <AuthShell
      showcase="sign-in"
      subtitle="Sign in to keep working on your resume."
      title="Welcome back"
    >
      <SignInForm />
      <p className="mt-6 text-center text-base">
        New here?{' '}
        <Link className="text-primary" to="/sign-up">
          Create a free account
        </Link>
      </p>
    </AuthShell>
  );
};

export const Route = createFileRoute('/sign-in')({
  component: SignInPage,
});
