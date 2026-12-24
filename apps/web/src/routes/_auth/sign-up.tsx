import type { FC, ReactNode } from "react";

import { SignUpForm } from "@components/auth/sign-up-form";
import { Card, CardContent } from "@components/ui/card";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowDownIcon, FileDownIcon, LinkIcon, PenLineIcon, UploadIcon } from "lucide-react";

const LeftContent = () => (
  <>
    <h1 className="text-4xl font-bold tracking-tight">Create your account</h1>
    <p className="text-muted-foreground mt-3 text-base">Start building your resume in minutes.</p>
    <div className="mt-8">
      <SignUpForm />
      <p className="mt-6 text-center text-base">
        Already have an account?{" "}
        <Link className="text-primary" to="/sign-in">
          Sign in
        </Link>
      </p>
    </div>
  </>
);

type ResumeOptionsProps = {
  className?: string;
  description: string;
  icon: ReactNode;
  title: string;
};
const ResumeOption: FC<ResumeOptionsProps> = ({ description, icon, title }) => (
  <Card className="from-primary/20 to-background/80 bg-linear-to-r">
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

const resumeOptions = [
  {
    description: "Build it section by section with guided prompts.",
    icon: <PenLineIcon />,
    title: "Start from scratch",
  },
  {
    description: "Add a PDF or Word file and we parse it into editable sections.",
    icon: <UploadIcon />,
    title: "Upload your resume",
  },
  {
    description: "Paste your profile link and we pull in your experience, education and skills.",
    icon: <LinkIcon />,
    title: "Import from LinkedIn",
  },
];

const RightContent = () => (
  <>
    <>
      <h2 className="text-4xl leading-tight font-bold">Start your resume your way.</h2>
      <p className="mt-4 text-lg">
        Choose how to begin, then export a polished PDF when you are done.
      </p>
    </>
    <div className="mt-10">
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
    </div>
  </>
);

export const Route = createFileRoute("/_auth/sign-up")({
  staticData: { authLeftSlot: LeftContent, authRightSlot: RightContent },
});
