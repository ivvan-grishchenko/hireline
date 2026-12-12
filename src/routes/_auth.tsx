import { BackgroundCubesGrid } from '@components/ui/background-cubes-grid/background-cubes-grid';
import { ClientOnly, Outlet, createFileRoute, useMatches } from '@tanstack/react-router';
import { FileTextIcon } from 'lucide-react';

const Logo = () => (
  <div className="relative z-10 flex items-center gap-2.5">
    <div className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-lg">
      <FileTextIcon />
    </div>
    <span className="text-xl font-bold tracking-tight">Hireline</span>
  </div>
);

const CubesFallbackComp = () => <div className="bg-background absolute inset-0" />;
const cubesFallback = <CubesFallbackComp />;

const RouteComponent = () => {
  const matches = useMatches();

  const LeftSlot = matches.findLast((m) => m.staticData.authLeftSlot)?.staticData.authLeftSlot;
  const RightSlot = matches.findLast((m) => m.staticData.authRightSlot)?.staticData.authRightSlot;

  return (
    <main className="flex min-h-screen flex-col lg:flex-row">
      <section className="bg-rad-grad flex w-full flex-col px-6 py-8 lg:w-1/3 lg:px-16 lg:py-10">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">{LeftSlot ? <LeftSlot /> : <Outlet />}</div>
        </div>
      </section>
      <aside className="bg-rad-grad relative hidden flex-col justify-center px-12 py-16 lg:flex lg:w-2/3 lg:px-16">
        <ClientOnly fallback={cubesFallback}>
          <BackgroundCubesGrid variant="perspective" />
        </ClientOnly>
        <div className="relative z-10 mx-auto w-full max-w-lg">
          {RightSlot ? <RightSlot /> : null}
        </div>
      </aside>
    </main>
  );
};

export const Route = createFileRoute('/_auth')({
  component: RouteComponent,
});
