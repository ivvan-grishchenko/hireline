import { VerifyEmail } from "@components/auth/verify-email";
import { Card, CardContent, CardHeader } from "@components/ui/card";
import { createFileRoute } from "@tanstack/react-router";
import { CircleCheckIcon } from "lucide-react";
import { z } from "zod";

const searchSchema = z.object({
  token: z.string().optional(),
});

const rightContent: { title: string; description: string }[] = [
  {
    description: "Only someone with access to this inbox can finish signing up",
    title: "Your account is protected",
  },
  {
    description: "Everything Hireline offers opens up once the address is confirmed",
    title: "Templates and PDF export unlock",
  },
  {
    description: "Password resets and sign-in links go to this address",
    title: "Recover your account by email",
  },
];

const RightContent = () => (
  <>
    <>
      <h2 className="text-4xl leading-tight font-bold">One last step, then you're in</h2>
      <p className="mt-4 text-lg">
        Confirm your email to protect your account and start building your resume
      </p>
    </>
    <div className="mt-10">
      <Card>
        <CardHeader>What happens next</CardHeader>
        <CardContent>
          {rightContent.map(({ description, title }) => (
            <div key={title} className="flex flex-row items-center gap-3">
              <CircleCheckIcon className="text-primary" />
              <div className="flex-col gap-0.5">
                <p className="font-semibold">{title}</p>
                <p>{description}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  </>
);

export const Route = createFileRoute("/_auth/verify-email")({
  component: VerifyEmail,
  staticData: { authRightSlot: RightContent },
  validateSearch: searchSchema,
});
