import { AuthShell } from '@components/auth/auth-shell';
import { SignUpForm } from '@components/auth/sign-up-form';
import { Link, createFileRoute } from '@tanstack/react-router';

const SignUpPage = () => {
  return (
    <AuthShell
      showcase="sign-up"
      subtitle="Start building your resume in minutes."
      title="Create your account"
    >
      <SignUpForm />
      <p className="mt-6 text-center text-base">
        Already have an account?{' '}
        <Link className="text-primary" to="/sign-in">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
};

export const Route = createFileRoute('/sign-up')({
  component: SignUpPage,
});
