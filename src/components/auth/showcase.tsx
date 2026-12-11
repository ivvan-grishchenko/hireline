import type { ReactNode } from 'react';

import { Badge } from '@components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader } from '@components/ui/card';
import { cn } from '@lib/utils';
import {
  ArrowDownIcon,
  CircleCheckIcon,
  FileDownIcon,
  LinkIcon,
  PenLineIcon,
  UploadIcon,
} from 'lucide-react';

import type { Showcase } from './auth-shell';

const ResumeOption = ({
  description,
  icon,
  title,
}: {
  description: string;
  icon: ReactNode;
  title: string;
  className?: string;
}) => (
  <Card className="from-primary/20 to-primary/80 bg-linear-to-r">
    <CardContent className="flex-row items-center gap-4">
      <div className="bg-accent text-foreground flex size-11 shrink-0 items-center justify-center rounded-lg">
        {icon}
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-lg font-semibold">{title}</p>
        <p className="text-base">{description}</p>
      </div>
    </CardContent>
  </Card>
);

const SignInShowcase = () => (
  <Card className="relative overflow-visible">
    <CardHeader className="border-b-border border-b">
      <CardDescription>
        <p className="text-accent-foreground text-2xl font-bold">Alex Morgan</p>
        <p className="text-primary mt-1 font-semibold">Product Designer</p>
        <p className="mt-1 text-sm">alex.morgan@email.com · Austin, TX</p>
      </CardDescription>
    </CardHeader>
    <CardContent>
      <p className="text-xs font-semibold tracking-wide">EXPERIENCE</p>
      <div className="mt-4 flex items-start justify-between gap-4">
        <p className="font-semibold">Senior Designer, Northwind Studio</p>
        <p className="text-sm">2021 – Present</p>
      </div>
      <ul className="mt-2 list-disc pl-5 text-sm">
        <li>Led the redesign of a mobile onboarding flow.</li>
        <li>Built a shared component library with engineers.</li>
      </ul>
      <div className="mt-4 flex items-start justify-between gap-4">
        <p className="font-semibold">Designer, Brightside Labs</p>
        <p className="text-sm">2018 – 2021</p>
      </div>
      <p className="mt-6 text-xs font-semibold tracking-wide">SKILLS</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {['Figma', 'User research', 'Prototyping'].map((skill) => (
          <Badge key={skill}>{skill}</Badge>
        ))}
      </div>
    </CardContent>
    <Badge variant="secondary" className="absolute right-6 -bottom-3">
      <CircleCheckIcon className="fill-[#16a34a]" />
      Exported as PDF
    </Badge>
  </Card>
);

const resumeOptions = [
  {
    description: 'Build it section by section with guided prompts.',
    icon: <PenLineIcon />,
    title: 'Start from scratch',
  },
  {
    description: 'Add a PDF or Word file and we parse it into editable sections.',
    icon: <UploadIcon />,
    title: 'Upload your resume',
  },
  {
    description: 'Paste your profile link and we pull in your experience, education and skills.',
    icon: <LinkIcon />,
    title: 'Import from LinkedIn',
  },
];

const SignUpShowcase = () => (
  <>
    <p className="text-xs font-semibold tracking-wide">CHOOSE HOW TO START</p>
    <div className="mt-4 flex flex-col gap-4">
      {resumeOptions.map(({ description, icon, title }) => (
        <ResumeOption key={title} description={description} icon={icon} title={title} />
      ))}
      <div className="flex justify-center">
        <ArrowDownIcon />
      </div>
      <ResumeOption
        description="Download a clean, print-ready PDF whenever you want."
        // oxlint-disable-next-line react-perf/jsx-no-jsx-as-prop
        icon={<FileDownIcon />}
        title="Export to PDF"
      />
    </div>
  </>
);

const radialGradientClassname =
  'bg-radial-[circle_at_100%_0%] from-primary from-0% via-[color-mix(in_oklab,var(--primary)_50%,black)] via-45% to-[color-mix(in_oklab,var(--primary)_36%,black)] to-100%';

const Showcase = ({ variant }: { variant: Showcase }) => (
  <aside
    className={cn(
      'from-primary hidden flex-col justify-center px-12 py-16 lg:flex lg:w-2/3 lg:px-16',
      radialGradientClassname,
    )}
  >
    <div className="mx-auto w-full max-w-lg">
      {variant === 'sign-in' ? (
        <>
          <h2 className="text-4xl leading-tight font-bold">
            Build a resume that is ready to send.
          </h2>
          <p className="mt-4 text-lg">
            Pick a template, edit your details, and download a clean PDF in minutes.
          </p>
        </>
      ) : (
        <>
          <h2 className="text-4xl leading-tight font-bold">Start your resume your way.</h2>
          <p className="mt-4 text-lg">
            Choose how to begin, then export a polished PDF when you are done.
          </p>
        </>
      )}
      <div className="mt-10">{variant === 'sign-in' ? <SignInShowcase /> : <SignUpShowcase />}</div>
    </div>
  </aside>
);

export { Showcase };
