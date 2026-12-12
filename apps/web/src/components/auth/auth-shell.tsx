import type { ReactNode } from 'react';

import { FileTextIcon } from 'lucide-react';

import { Showcase as ShowcaseComp } from './showcase';

type Showcase = 'sign-in' | 'sign-up';

type AuthShellProps = {
  children: ReactNode;
  showcase: Showcase;
  subtitle: string;
  title: string;
};

const Logo = () => (
  <div className="flex items-center gap-2.5">
    <div className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-lg">
      <FileTextIcon />
    </div>
    <span className="text-xl font-bold tracking-tight">Hireline</span>
  </div>
);

const LegalFooter = () => (
  <footer className="text-muted-foreground flex flex-wrap items-center gap-1.5 text-sm">
    <span>© Hireline</span>
    <span aria-hidden="true">·</span>
    <span className="text-primary cursor-pointer underline">Privacy</span>
    <span aria-hidden="true">·</span>
    <span className="text-primary cursor-pointer underline">Terms</span>
  </footer>
);

const AuthShell = ({ children, showcase, subtitle, title }: AuthShellProps) => {
  return (
    <main className="flex min-h-screen flex-col lg:flex-row">
      <section className="flex w-full flex-col px-6 py-8 lg:w-1/3 lg:px-16 lg:py-10">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">
            <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
            <p className="text-muted-foreground mt-3 text-base">{subtitle}</p>
            <div className="mt-8">{children}</div>
          </div>
        </div>
        <LegalFooter />
      </section>
      <ShowcaseComp variant={showcase} />
    </main>
  );
};

export type { AuthShellProps, Showcase };
export { AuthShell };
