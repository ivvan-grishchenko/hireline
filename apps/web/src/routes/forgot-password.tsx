import { ForgotPasswordForm } from '@components/auth/forgot-password-form';
import { Link, createFileRoute } from '@tanstack/react-router';

const RouteComponent = () => {
  return (
    <main className="flex min-h-screen flex-col lg:flex-row">
      <section className="flex w-full flex-col px-6 py-8 lg:w-1/3 lg:px-16 lg:py-10">
        <ForgotPasswordForm />
        <p className="mt-6 text-center text-base">
          Remembered it?{' '}
          <Link className="text-primary underline" to="/sign-in">
            Back to sign in
          </Link>
        </p>
      </section>
      <aside className="bg-rad-grad from-primary hidden flex-col justify-center px-12 py-16 lg:flex lg:w-2/3 lg:px-16">
        <h2 className="text-4xl leading-tight font-bold">Get back to building your resume</h2>
        <p className="mt-4 text-lg">Reset links expire after one hour for your security</p>
      </aside>
    </main>
  );
};

export const Route = createFileRoute('/forgot-password')({
  component: RouteComponent,
});
