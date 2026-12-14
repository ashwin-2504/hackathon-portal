import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Separator } from "@/components/ui/separator";
import {
  Calendar,
  MapPin,
  Users,
  Trophy,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Radio,
  Clock,
  Sparkles,
  FileText,
  HelpCircle,
  Award,
  Globe2,
  Lock,
  GraduationCap,
  Settings,
  AlertCircle,
  Archive,
} from "lucide-react";
import { formatDate, formatDateTime } from "@/lib/utils";

interface PageProps {
  params: {
    slug: string;
  };
}

export default async function HackathonDetailsPage({ params }: PageProps) {
  const session = await auth();
  const userId = session?.user?.id;

  let hackathon: any = null;

  try {
    hackathon = await db.hackathon.findUnique({
      where: { slug: params.slug },
      include: {
        committee: { include: { members: true } },
        registrations: {
          where: userId ? { userId } : { id: "none" },
          include: {
            team: {
              include: {
                members: {
                  include: { user: true },
                },
              },
            },
          },
        },
        _count: {
          select: { registrations: true, teams: true },
        },
      },
    });
  } catch (e) {
    console.warn("DB lookup error:", e);
  }

  if (!hackathon) {
    notFound();
  }

  const isOrganizer = Boolean(
    userId &&
      (hackathon.committee?.members?.some((m: any) => m.userId === userId) ||
        session?.user?.role === "ADMIN")
  );

  // Private / Draft Access Protection (WF-01 / WF-02 / AT-02)
  if (hackathon.status === "DRAFT" && !isOrganizer) {
    notFound();
  }

  const userRegistration = hackathon.registrations?.[0];
  const isRegistered = Boolean(userRegistration);
  const isOpenToAll = hackathon.audience === "ALL_COLLEGES";

  const renderStatusBadge = () => {
    switch (hackathon.status) {
      case "DRAFT":
        return (
          <span className="badge-pastel-amber inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
            <Clock className="h-3 w-3" /> Draft (Unpublished)
          </span>
        );
      case "PUBLISHED":
        return (
          <span className="badge-pastel-blue inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
            <Clock className="h-3 w-3" /> Upcoming
          </span>
        );
      case "REGISTRATION_OPEN":
        return (
          <span className="badge-pastel-emerald inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
            <CheckCircle2 className="h-3 w-3" /> Registration Open
          </span>
        );
      case "HACKING_LIVE":
        return (
          <span className="badge-pastel-rose inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider animate-pulse">
            <Radio className="h-3 w-3" /> Live Sprint
          </span>
        );
      case "JUDGING":
        return (
          <span className="badge-pastel-purple inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
            <Award className="h-3 w-3" /> Submissions Under Review
          </span>
        );
      case "COMPLETED":
        return (
          <span className="badge-pastel-blue inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
            <CheckCircle2 className="h-3 w-3" /> Concluded
          </span>
        );
      case "ARCHIVED":
        return (
          <span className="inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-800 border border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700">
            <Archive className="h-3 w-3 text-slate-500" /> Archived
          </span>
        );
      case "CANCELLED":
        return (
          <span className="badge-pastel-rose inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
            Cancelled
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen pb-16">
      {/* Banner Header */}
      <div className="relative border-b bg-card">
        <div className="relative h-64 md:h-80 w-full overflow-hidden bg-slate-900">
          <Image
            src={
              hackathon.bannerUrl ||
              "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80"
            }
            alt={hackathon.title}
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
        </div>

        <div className="container relative -mt-24 px-4 sm:px-8 pb-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {renderStatusBadge()}

                {isOrganizer && (
                  <span className="badge-pastel-amber inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[10px] font-bold">
                    <ShieldCheck className="h-3 w-3" /> You are an Organizer
                  </span>
                )}
                {isOpenToAll ? (
                  <span className="badge-pastel-purple inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[10px] font-bold">
                    <Globe2 className="h-3 w-3" /> State-Level &bull; Open to All Outside Colleges
                  </span>
                ) : (
                  <span className="badge-pastel-amber inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[10px] font-bold">
                    <Lock className="h-3 w-3" /> PREC Loni Internal Sprints Only
                  </span>
                )}

                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground bg-card px-2.5 py-0.5 rounded-md border shadow-2xs">
                  <GraduationCap className="h-3.5 w-3.5 text-primary" />
                  {hackathon.department || "Engineering Dept"}, PREC Loni
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-foreground">
                {hackathon.title}
              </h1>

              <p className="text-sm sm:text-base text-muted-foreground max-w-2xl leading-relaxed">
                {hackathon.tagline}
              </p>
            </div>

            {/* Action CTA */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch md:items-end">
              {isOrganizer && (
                <Button asChild size="lg" className="gap-2 font-bold shadow-md text-xs sm:text-sm">
                  <Link href={`/organizer/hackathons/${hackathon.id}`}>
                    <Settings className="h-4 w-4" />
                    Manage Hackathon Console
                  </Link>
                </Button>
              )}

              {isRegistered ? (
                <Button asChild size="lg" variant={isOrganizer ? "outline" : "default"} className="gap-2 font-bold text-xs sm:text-sm">
                  <Link href="/dashboard">
                    <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                    View Registration & Team
                  </Link>
                </Button>
              ) : hackathon.status === "REGISTRATION_OPEN" ? (
                <Button asChild size="lg" className="gap-2 font-bold shadow-md text-xs sm:text-sm">
                  <Link href={`/hackathons/${hackathon.slug}/register`}>
                    Register Team Now
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              ) : hackathon.status === "HACKING_LIVE" ? (
                <Button asChild size="lg" variant={isOrganizer ? "outline" : "destructive"} className="gap-2 font-bold shadow-md text-xs sm:text-sm">
                  <Link href={`/hackathons/${hackathon.slug}/live`}>
                    <Radio className="h-4 w-4 animate-pulse" />
                    Enter Live Hack Portal
                  </Link>
                </Button>
              ) : hackathon.status === "PUBLISHED" ? (
                <Button size="lg" disabled variant="outline" className="gap-2 font-bold text-xs sm:text-sm">
                  <Clock className="h-4 w-4" />
                  Registration Opening Soon
                </Button>
              ) : hackathon.status === "JUDGING" ? (
                <Button size="lg" disabled variant="outline" className="gap-2 font-bold text-xs sm:text-sm">
                  <Award className="h-4 w-4" />
                  Submissions Under Review
                </Button>
              ) : hackathon.status === "COMPLETED" ? (
                <Button size="lg" disabled variant="outline" className="gap-2 font-bold text-xs sm:text-sm">
                  <CheckCircle2 className="h-4 w-4" />
                  Event Concluded
                </Button>
              ) : hackathon.status === "ARCHIVED" ? (
                <Button size="lg" disabled variant="outline" className="gap-2 font-bold text-xs sm:text-sm">
                  <Archive className="h-4 w-4" />
                  Event Archived
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {hackathon.status === "ARCHIVED" && (
        <div className="container px-4 sm:px-8 pt-4">
          <div className="rounded-md border border-slate-300 bg-slate-50 dark:bg-slate-900/60 p-4 text-xs text-slate-700 dark:text-slate-300 flex items-center gap-2">
            <Archive className="h-4 w-4 text-slate-500 shrink-0" />
            <span>
              <strong>Collegiate Archive:</strong> This hackathon concluded and was archived into the PREC academic records. Project submissions and winner outcomes are permanently preserved.
            </span>
          </div>
        </div>
      )}

      {/* Main Details & Tabs */}
      <div className="container px-4 sm:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
                        {/* Official Declared Results Banner */}
            {hackathon.results && (
              <div className="rounded-md border border-emerald-500/40 bg-emerald-50/60 dark:bg-emerald-950/20 p-5 space-y-4 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-500/20 pb-3">
                  <div className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-amber-500" />
                    <div>
                      <h3 className="font-bold text-sm text-foreground">Official Competition Results &amp; Honors</h3>
                      <p className="text-[11px] text-muted-foreground">
                        Declared by {hackathon.results.declaredBy?.name || "Organizing Committee"} &bull; {formatDateTime(hackathon.results.declaredAt)}
                      </p>
                    </div>
                  </div>
                  <span className="badge-pastel-emerald text-[10px] px-2 py-0.5 rounded-sm font-bold w-fit">
                    Verified Results
                  </span>
                </div>

                {hackathon.results.remarks && (
                  <p className="text-xs text-muted-foreground italic leading-relaxed bg-card/60 p-3 rounded-md border border-emerald-500/10">
                    &ldquo;{hackathon.results.remarks}&rdquo;
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {hackathon.results.winners?.map((w: any, idx: number) => (
                    <div key={idx} className="rounded-lg border bg-card p-3.5 space-y-1.5 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="badge-pastel-purple text-[10px] font-bold px-2 py-0.5 rounded-sm flex items-center gap-1">
                          <Award className="h-3 w-3" /> {w.awardTitle}
                        </span>
                        {w.prizeAmount && (
                          <span className="font-bold text-xs text-primary font-mono">{w.prizeAmount}</span>
                        )}
                      </div>
                      <h4 className="font-bold text-sm text-foreground">Team: {w.teamName}</h4>
                      {w.projectTitle && (
                        <p className="text-xs text-muted-foreground">
                          Project: <strong className="text-foreground">{w.projectTitle}</strong>
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {isRegistered && (
              <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-xs text-emerald-900 dark:text-emerald-200">
                    You are registered for {hackathon.title}!
                  </h4>
                  <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
                    {userRegistration.team ? (
                      <>
                        Team: <strong>{userRegistration.team.name}</strong> &bull; Join Code:{" "}
                        <code className="bg-emerald-200 dark:bg-emerald-900/60 px-1.5 py-0.5 rounded font-mono font-bold">
                          {userRegistration.team.joinCode}
                        </code>
                      </>
                    ) : (
                      "Registered solo. Join or assemble a team anytime before the competition starts."
                    )}
                  </p>
                </div>
              </div>
            )}

            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="flex w-full justify-start overflow-x-auto no-scrollbar bg-muted/60">
                <TabsTrigger value="overview" className="text-xs font-semibold whitespace-nowrap">Overview</TabsTrigger>
                <TabsTrigger value="tracks" className="text-xs font-semibold whitespace-nowrap">Tracks & Bounties</TabsTrigger>
                <TabsTrigger value="schedule" className="text-xs font-semibold whitespace-nowrap">Schedule Milestones</TabsTrigger>
                <TabsTrigger value="prizes" className="text-xs font-semibold whitespace-nowrap">Prizes & FAQs</TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value="overview" className="mt-6 space-y-6">
                <Card className="border bg-card">
                  <CardHeader>
                    <CardTitle className="text-base font-bold text-foreground">About {hackathon.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs sm:text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
                    {hackathon.description}
                  </CardContent>
                </Card>

                
              </TabsContent>

              {/* Tracks Tab */}
              <TabsContent value="tracks" className="mt-6 space-y-4">
                {Array.isArray(hackathon.tracks) && hackathon.tracks.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {hackathon.tracks.map((track: any, idx: number) => (
                      <Card key={idx} className="border bg-card">
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-sm font-bold text-foreground">
                              {track.name || track.title}
                            </CardTitle>
                            <Sparkles className="h-4 w-4 text-amber-500" />
                          </div>
                        </CardHeader>
                        <CardContent className="text-xs text-muted-foreground space-y-2.5">
                          <p className="leading-relaxed">{track.description}</p>
                          {track.prize && (
                            <div className="rounded-md badge-pastel-amber px-2.5 py-1 font-bold text-[11px] inline-block">
                              Track Bounty: {track.prize}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card className="border border-dashed bg-card/60 p-8 text-center space-y-2.5">
                    <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <h4 className="text-sm font-bold text-foreground">General Innovation & Open Problem Track</h4>
                    <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                      This hackathon invites open prototype innovation across engineering disciplines. Specialized problem statements may be announced by mentors during the opening briefing.
                    </p>
                  </Card>
                )}
              </TabsContent>

              {/* Schedule Milestones Tab */}
              <TabsContent value="schedule" className="mt-6 space-y-4">
                <Card className="border bg-card">
                  <CardHeader>
                    <CardTitle className="text-base font-bold flex items-center gap-2">
                      <Clock className="h-4 w-4 text-primary" />
                      Hackathon Timeline & Milestones
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="relative border-l-2 border-primary/30 pl-4 space-y-6 text-xs">
                      {(Array.isArray(hackathon.scheduleMilestones) && hackathon.scheduleMilestones.length > 0
                        ? hackathon.scheduleMilestones
                        : [
                            { day: "Day 1", time: "08:30 AM", title: "Reporting & Kit Distribution", description: "Verification at PREC Central Lobby" },
                            { day: "Day 1", time: "10:00 AM", title: "Inaugural Ceremony", description: "Problem statements release by PRES dignitaries" },
                            { day: "Day 1", time: "11:00 AM", title: "Hacking Sprint Begins", description: "24/7 access to labs, high-speed Wi-Fi & power" },
                            { day: "Day 2", time: "11:00 AM", title: "Submissions Hard Deadline", description: "Final code freeze and project submissions" },
                          ]
                      ).map((m: any, idx: number) => (
                        <div key={idx} className="relative">
                          <div className="absolute -left-[20px] top-1.5 h-2 w-2 rounded-xs bg-primary" />
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-primary">{m.day || "Day 1"} &bull; {m.time}</span>
                            <span className="font-bold text-foreground">{m.title}</span>
                          </div>
                          {m.description && (
                            <p className="text-muted-foreground text-[11px] mt-0.5 leading-relaxed">
                              {m.description}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Prizes & FAQs */}
              <TabsContent value="prizes" className="mt-6 space-y-6">
                {Array.isArray(hackathon.prizes) && hackathon.prizes.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {hackathon.prizes.map((prize: any, idx: number) => (
                      <Card key={idx} className="border bg-card text-center p-5 space-y-2">
                        <Trophy className="h-8 w-8 text-amber-500 mx-auto" />
                        <h4 className="font-bold text-sm text-foreground">{prize.title}</h4>
                        <p className="text-xl font-black text-primary">{prize.amount}</p>
                        {prize.perks && <p className="text-[11px] text-muted-foreground">{prize.perks}</p>}
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card className="border border-dashed bg-card/60 p-8 text-center space-y-2.5">
                    <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/10 text-amber-600">
                      <Trophy className="h-5 w-5" />
                    </div>
                    <h4 className="text-sm font-bold text-foreground">Awards & Institutional Recognition</h4>
                    <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                      Prizes, merit trophies, participation certificates, and AICTE activity credits will be presented to outstanding team projects. Specific prize distributions will be announced prior to evaluation.
                    </p>
                  </Card>
                )}

                {Array.isArray(hackathon.faqs) && hackathon.faqs.length > 0 && (
                  <Card className="border bg-card">
                    <CardHeader>
                      <CardTitle className="text-base font-bold flex items-center gap-2">
                        <HelpCircle className="h-4 w-4 text-primary" />
                        Frequently Asked Questions
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Accordion type="single" collapsible className="w-full">
                        {hackathon.faqs.map((faq: any, idx: number) => (
                          <AccordionItem key={idx} value={`faq-${idx}`}>
                            <AccordionTrigger className="text-xs font-semibold text-left">
                              {faq.q}
                            </AccordionTrigger>
                            <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                              {faq.a}
                            </AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            </Tabs>
          </div>

          {/* Right Sidebar - Event Meta */}
          <div className="space-y-6">
            <Card className="border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" />
                  Key Details
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4 text-xs">
                <div>
                  <span className="text-muted-foreground font-medium">Hacking Window</span>
                  <p className="font-bold text-foreground mt-0.5">
                    {formatDate(hackathon.hackingStart)} &ndash; {formatDate(hackathon.hackingEnd)}
                  </p>
                </div>

                <div>
                  <span className="text-muted-foreground font-medium">Registration Deadline</span>
                  <p className="font-bold text-foreground mt-0.5">
                    {formatDateTime(hackathon.registrationEnd)}
                  </p>
                </div>

                <div>
                  <span className="text-muted-foreground font-medium">Team Size</span>
                  <p className="font-bold text-foreground mt-0.5">
                    {hackathon.minTeamSize} to {hackathon.maxTeamSize} Members{" "}
                    {hackathon.allowSolo ? "(Individual participation permitted)" : "(Solo participation disabled)"}
                  </p>
                </div>

                <div>
                  <span className="text-muted-foreground font-medium">Location & Campus Venue</span>
                  <p className="font-bold text-foreground mt-0.5">
                    {hackathon.venue || "Central Computing Facility, PREC Campus, Loni"}
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    Format: {hackathon.locationType.replace("_", " ")}
                  </p>
                </div>

                <div className="pt-2 border-t">
                  <span className="text-muted-foreground font-medium">Organizing Committee</span>
                  <p className="font-bold text-foreground mt-0.5">
                    {hackathon.committee?.name}
                  </p>
                  <p className="text-[11px] text-primary mt-0.5 font-semibold">
                    {hackathon.committee?.contactEmail}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
