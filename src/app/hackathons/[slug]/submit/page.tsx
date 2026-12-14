import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Users, ArrowLeft, Lock, Mail } from "lucide-react";
import { ProjectSubmissionForm } from "./submission-form";

interface PageProps {
  params: { slug: string };
}

export default async function SubmitProjectPage({ params }: PageProps) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=/hackathons/${params.slug}/submit`);
  }

  const userId = session.user.id;

  let hackathon: any = null;
  let userReg: any = null;

  try {
    hackathon = await db.hackathon.findUnique({
      where: { slug: params.slug },
      include: {
        committee: true,
      },
    });

    userReg = await db.registration.findFirst({
      where: {
        hackathonId: hackathon ? hackathon.id : "invalid-id",
        userId,
      },
      include: {
        team: {
          include: {
            submission: true,
          },
        },
      },
    });
  } catch (err) {
    console.warn("DB lookup error:", err);
  }

  if (!hackathon) {
    notFound();
  }

  // Lifecycle check: Submissions only allowed during HACKING_LIVE (WF-12 / AT-12)
  if (hackathon.status !== "HACKING_LIVE") {
    return (
      <div className="container max-w-lg py-20 px-4 text-center">
        <Card className="border bg-card p-8 space-y-4 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Submissions Locked</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Project prototype submissions for <strong>{hackathon.title}</strong> are only accepted during the live hacking sprint (current status: <strong>{hackathon.status}</strong>).
          </p>
          <div className="pt-2">
            <Button asChild size="sm">
              <Link href={`/hackathons/${hackathon.slug}`}>Back to Hackathon</Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!userReg) {
    const contactEmail = hackathon.committee?.contactEmail;
    return (
      <div className="container max-w-lg py-20 px-4 text-center">
        <Card className="border bg-card p-8 space-y-4 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Registration Not Found</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            You do not have an active registration for <strong>{hackathon.title}</strong>. Online registration is now closed because the hacking sprint is live.
          </p>
          {contactEmail && (
            <p className="text-xs text-muted-foreground leading-relaxed">
              If you are a participating student needing desk check-in or team registration, please reach out directly to the organizing committee at{" "}
              <a href={`mailto:${contactEmail}`} className="text-primary font-semibold underline underline-offset-2">
                {contactEmail}
              </a>{" "}
              or visit the PREC campus desk.
            </p>
          )}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
            {contactEmail && (
              <Button asChild size="sm" className="font-bold text-xs w-full sm:w-auto gap-1.5">
                <a href={`mailto:${contactEmail}`}>
                  <Mail className="h-3.5 w-3.5" />
                  Contact Organizer
                </a>
              </Button>
            )}
            <Button asChild variant="outline" size="sm" className="text-xs w-full sm:w-auto">
              <Link href={`/hackathons/${hackathon.slug}`}>Back to Hackathon</Link>
            </Button>
            <Button asChild variant="ghost" size="sm" className="text-xs w-full sm:w-auto">
              <Link href="/dashboard">My Dashboard</Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!userReg.team) {
    const contactEmail = hackathon.committee?.contactEmail;
    return (
      <div className="container max-w-lg py-20 px-4 text-center">
        <Card className="border bg-card p-8 space-y-4 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Users className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Registered Team Required</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            You are registered as a solo participant in <strong>{hackathon.title}</strong>. Project submissions require a registered team.
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            During the live hacking sprint, new team creation is managed at the desk. Please coordinate with your team leader or contact the organizing committee.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
            {contactEmail && (
              <Button asChild size="sm" className="font-bold text-xs w-full sm:w-auto gap-1.5">
                <a href={`mailto:${contactEmail}`}>
                  <Mail className="h-3.5 w-3.5" />
                  Contact Organizer
                </a>
              </Button>
            )}
            <Button asChild variant="outline" size="sm" className="text-xs w-full sm:w-auto">
              <Link href={`/hackathons/${hackathon.slug}`}>Back to Hackathon</Link>
            </Button>
            <Button asChild variant="ghost" size="sm" className="text-xs w-full sm:w-auto">
              <Link href="/dashboard">My Dashboard</Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="container max-w-2xl py-12 px-4 sm:px-8">
      <div className="mb-6 space-y-1">
        <Button asChild variant="ghost" size="sm" className="gap-1 mb-2 text-xs font-semibold -ml-2">
          <Link href={`/hackathons/${hackathon.slug}`}>
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Hackathon
          </Link>
        </Button>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Project Submission</h1>
        <p className="text-sm text-muted-foreground">
          Submit your team&apos;s project for <strong>{hackathon.title}</strong> (Team: {userReg.team.name})
        </p>
      </div>

      <ProjectSubmissionForm
        hackathonId={hackathon.id}
        teamId={userReg.team.id}
        slug={hackathon.slug}
        initialData={userReg.team.submission}
        tracks={Array.isArray(hackathon.tracks) ? hackathon.tracks : []}
      />
    </div>
  );
}
