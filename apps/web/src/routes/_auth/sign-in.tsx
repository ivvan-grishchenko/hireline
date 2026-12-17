import { SignInForm } from "@components/auth/sign-in-form";
import { Badge } from "@components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader } from "@components/ui/card";
import { Link, createFileRoute } from "@tanstack/react-router";
import { CircleCheckIcon } from "lucide-react";

const LeftContent = () => (
  <>
    <h1 className="text-4xl font-bold tracking-tight">Welcome back</h1>
    <p className="text-muted-foreground mt-3 text-base">Sign in to keep working on your resume.</p>
    <div className="mt-8">
      <SignInForm />
      <p className="mt-6 text-center text-base">
        New here?{" "}
        <Link className="text-primary" to="/sign-up">
          Create a free account
        </Link>
      </p>
    </div>
  </>
);

const RightContent = () => (
  <>
    <>
      <h2 className="text-4xl leading-tight font-bold">Build a resume that is ready to send.</h2>
      <p className="mt-4 text-lg">
        Pick a template, edit your details, and download a clean PDF in minutes.
      </p>
    </>
    <div className="mt-10">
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
            {["Figma", "User research", "Prototyping"].map((skill) => (
              <Badge key={skill}>{skill}</Badge>
            ))}
          </div>
        </CardContent>
        <Badge variant="secondary" className="absolute right-6 -bottom-3">
          <CircleCheckIcon className="fill-[#16a34a]" />
          Exported as PDF
        </Badge>
      </Card>
    </div>
  </>
);

export const Route = createFileRoute("/_auth/sign-in")({
  staticData: { authLeftSlot: LeftContent, authRightSlot: RightContent },
});
