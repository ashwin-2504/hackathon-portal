import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GraduationCap, ArrowLeft, Clock, CheckCircle2, Lock } from "lucide-react";
import { RegisterHackathonForm } from "./register-form";
import { StudentType } from "@prisma/client";

interface PageProps {
  params: { slug: string };
}

export default async function RegisterHackathonPage({ params }: PageProps) {
  const session = await auth();

  if (!session?.user) {
    return (
      <div className="container max-w-lg py-20 px-4">
        <Card className="text-center p-6 border-dashed bg-card">
          <CardHeader>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-primary/10 text-primary mb-2">
              <GraduationCap className="h-6 w-6" />
            </div>
            <CardTitle className="text-lg">Sign In to Register</CardTitle>
            <CardDescription className="text-xs">
              You need an account to participate in this hackathon. Both PREC Loni students and outside university students are welcome.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button asChild className="w-full text-xs font-bold">
              <Link href={`/login?callbackUrl=/hackathons/${params.slug}/register`}>
                Sign In to Continue
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full text-xs font-semibold">
              <Link href="/register">Create New Account</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const userId = session.user.id;

  const hackathon = await db.hackathon.findUnique({
    where: { slug: params.slug },
    include: {
      registrations: userId ? { where: { userId } } : false,
    },
  });

  if (!hackathon) {
    notFound();
  }

  // Already registered check
  if (hackathon.registrations && hackathon.registrations.length > 0) {
    return (
      <div className="container max-w-lg py-20 px-4 text-center">
        <Card className="border bg-card p-8 space-y-4 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Already Registered</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            You are already registered for <strong>{hackathon.title}</strong>. You can view your team details, join code, and desk pass in your dashboard.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
            <Button asChild size="sm" className="font-bold text-xs">
              <Link href="/dashboard">Go to Student Dashboard</Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="text-xs">
              <Link href={`/hackathons/${hackathon.slug}`}>Back to Event</Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Lifecycle check (WF-05 / Sec 6)
  if (hackathon.status !== "REGISTRATION_OPEN") {
    return (
      <div className="container max-w-lg py-20 px-4 text-center">
        <Card className="border bg-card p-8 space-y-4 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
            <Clock className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Registration Not Open</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Registrations are not currently open for <strong>{hackathon.title}</strong>. The event is currently in the <strong>{hackathon.status}</strong> stage.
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

  // Audience check (WF-05 / AT-03)
  if (hackathon.audience === "INTERNAL_ONLY" && session.user.studentType === StudentType.EXTERNAL) {
    return (
      <div className="container max-w-lg py-20 px-4 text-center">
        <Card className="border bg-card p-8 space-y-4 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Internal Competition Only</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            <strong>{hackathon.title}</strong> is reserved exclusively for internal students of Pravara Rural Engineering College (PREC), Loni.
          </p>
          <div className="pt-2">
            <Button asChild size="sm">
              <Link href="/#explore">Explore Open Hackathons</Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="container max-w-2xl py-12 px-4 sm:px-8 space-y-6">
      <div className="space-y-1">
        <Button asChild variant="ghost" size="sm" className="gap-1 mb-2 text-xs font-semibold -ml-2">
          <Link href={`/hackathons/${hackathon.slug}`}>
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Hackathon Overview
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-primary uppercase tracking-wider">
            Pravara Rural Engineering College
          </span>
          <span className="text-muted-foreground">&bull;</span>
          <span className="text-xs text-muted-foreground">Hackathon Entry</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
          Team Registration
        </h1>
        <p className="text-xs text-muted-foreground">
          Registering for <strong>{hackathon.title}</strong>
        </p>
      </div>

      <RegisterHackathonForm
        slug={hackathon.slug}
        allowSolo={hackathon.allowSolo}
        tracks={(hackathon.tracks as any[]) || []}
        user={{
          id: session.user.id || "",
          name: session.user.name || "Participant",
          email: session.user.email || "",
          studentType: session.user.studentType || "INTERNAL",
          collegeName: session.user.collegeName || "Pravara Rural Engineering College, Loni",
          department: session.user.department,
        }}
      />
    </div>
  );
}
