import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  Users,
  CheckCircle2,
  Radio,
  Clock,
  Pin,
  ExternalLink,
  Code2,
  Sparkles,
  ArrowLeft,
  GraduationCap,
  Globe2,
  FileText,
  Github,
  Mail,
  UserCheck,
  Award,
  Trophy,
} from "lucide-react";
import { formatDate, formatDateTime } from "@/lib/utils";
import { CheckInRoster } from "./checkin-roster";
import { AnnouncementPoster } from "./announcement-poster";
import { StatusSwitcher } from "./status-switcher";
import { ResultsDeclarer } from "./results-declarer";
import { requireHackathonOrganizer } from "@/lib/auth-guards";

interface PageProps {
  params: { id: string };
}

export default async function ManageHackathonPage({ params }: PageProps) {
  const session = await auth();
  if (!session?.user?.id && !session?.user?.email) {
    redirect(`/login?callbackUrl=/organizer/hackathons/${params.id}`);
  }

  // Authorization check (WF-14 / Sec 6.1)
  const { error: orgErr, user: currentUser, hackathon: authHackathon, isAdmin } =
    await requireHackathonOrganizer(params.id);

  if (orgErr || !authHackathon) {
    return (
      <div className="container max-w-lg py-20 px-4 text-center">
        <Card className="border p-8 space-y-4">
          <h2 className="text-xl font-bold text-destructive">Access Denied</h2>
          <p className="text-xs text-muted-foreground">
            {orgErr || "You are not an authorized organizer for this competition."}
          </p>
          <div className="pt-2">
            <Button asChild size="sm">
              <Link href="/organizer/dashboard">Return to Department Hub</Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  let hackathon: any = null;
  let checkedInCount = 0;
  let submissionsCount = 0;
  let outsideCount = 0;

  try {
    const [fetchedHackathon, checkedIn, submissions, outside] = await Promise.all([
      db.hackathon.findUnique({
        where: { id: params.id },
        include: {
          committee: {
            include: { members: true },
          },
          registrations: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  avatar: true,
                  role: true,
                  studentType: true,
                  collegeName: true,
                  collegeRollNo: true,
                  department: true,
                },
              },
              team: {
                include: {
                  members: {
                    include: {
                      user: {
                        select: {
                          id: true,
                          name: true,
                          email: true,
                          avatar: true,
                          role: true,
                          studentType: true,
                          collegeName: true,
                          collegeRollNo: true,
                          department: true,
                        },
                      },
                    },
                  },
                },
              },
            },
            orderBy: { createdAt: "desc" },
          },
          teams: {
            include: {
              members: {
                include: {
                  user: {
                    select: {
                      id: true,
                      name: true,
                      email: true,
                      avatar: true,
                      role: true,
                      studentType: true,
                      collegeName: true,
                      collegeRollNo: true,
                      department: true,
                    },
                  },
                },
              },
              submission: true,
              registrations: {
                include: {
                  user: {
                    select: {
                      id: true,
                      name: true,
                      email: true,
                      avatar: true,
                      role: true,
                      studentType: true,
                      collegeName: true,
                      collegeRollNo: true,
                      department: true,
                    },
                  },
                },
              },
            },
          },
          announcements: {
            orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
          },
        },
      }),
      db.registration.count({
        where: {
          hackathonId: params.id,
          status: "CHECKED_IN",
        },
      }),
      db.submission.count({
        where: {
          hackathonId: params.id,
        },
      }),
      db.registration.count({
        where: {
          hackathonId: params.id,
          studentType: "EXTERNAL",
        },
      }),
    ]);

    hackathon = fetchedHackathon;
    checkedInCount = checkedIn;
    submissionsCount = submissions;
    outsideCount = outside;
  } catch (err) {
    console.warn("DB lookup error:", err);
  }

  if (!hackathon) {
    notFound();
  }

  const resultsDeclared = Boolean(hackathon.results);

  const submissionsForResults = hackathon.teams
    .filter((t: any) => Boolean(t.submission))
    .map((t: any) => ({
      teamId: t.id,
      teamName: t.name,
      projectTitle: t.submission.title,
      track: t.submission.track,
    }));

  return (
    <div className="container px-4 sm:px-8 py-10 space-y-8">
      {/* Header */}
      <div>
        <Button asChild variant="ghost" size="sm" className="gap-1 mb-4 text-xs font-semibold">
          <Link href="/organizer/dashboard">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Department Hub
          </Link>
        </Button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge-pastel-purple text-[10px] font-bold px-2 py-0.5 rounded-sm">
                {hackathon.committee?.name || "Academic Committee"}
              </span>
              <span className="text-[10px] text-muted-foreground font-mono">
                /{hackathon.slug}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground mt-1">
              {hackathon.title}
            </h1>
            <p className="text-xs text-muted-foreground mt-1 flex flex-wrap items-center gap-2">
              <span>{hackathon.department}</span>
              <span>&bull;</span>
              <span>{formatDate(hackathon.registrationStart)} &ndash; {formatDate(hackathon.hackingEnd)}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button asChild variant="outline" size="sm" className="text-xs font-semibold">
              <Link href={`/hackathons/${hackathon.slug}`} target="_blank">
                <ExternalLink className="h-3.5 w-3.5 mr-1.5" /> Public Page
              </Link>
            </Button>
            <StatusSwitcher hackathonId={hackathon.id} currentStatus={hackathon.status} />
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border bg-card shadow-xs">
          <CardHeader className="p-4 pb-1">
            <CardDescription className="text-xs font-semibold">Participating Teams</CardDescription>
            <CardTitle className="text-2xl font-black text-foreground">
              {hackathon.teams.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
            {hackathon.registrations.length} Total Registrations
          </CardContent>
        </Card>

        <Card className="border bg-card shadow-xs">
          <CardHeader className="p-4 pb-1">
            <CardDescription className="text-xs font-semibold">Checked-In</CardDescription>
            <CardTitle className="text-2xl font-black text-emerald-700 dark:text-emerald-300">
              {checkedInCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
            Of {hackathon.registrations.length} Verified
          </CardContent>
        </Card>

        <Card className="border bg-card shadow-xs">
          <CardHeader className="p-4 pb-1">
            <CardDescription className="text-xs font-semibold">Project Submissions</CardDescription>
            <CardTitle className="text-2xl font-black text-blue-700 dark:text-blue-300">
              {submissionsCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
            Working Prototypes
          </CardContent>
        </Card>

        

        <Card className="border bg-card shadow-xs">
          <CardHeader className="p-4 pb-1">
            <CardDescription className="text-xs font-semibold">Results Status</CardDescription>
            <CardTitle className={`text-2xl font-black ${resultsDeclared ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
              {resultsDeclared ? "Declared" : "Pending"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
            {resultsDeclared ? "Winners Designated" : "Awaiting Manager Decision"}
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="teams" className="w-full">
        <TabsList className="flex w-full justify-start overflow-x-auto no-scrollbar bg-muted/60 p-1 h-auto gap-1">
          <TabsTrigger value="teams" className="text-xs font-semibold whitespace-nowrap">
            Teams ({hackathon.teams.length})
          </TabsTrigger>
          <TabsTrigger value="registrations" className="text-xs font-semibold whitespace-nowrap">
            Check-In Roster ({hackathon.registrations.length})
          </TabsTrigger>
          <TabsTrigger value="announcements" className="text-xs font-semibold whitespace-nowrap">
            Announcements ({hackathon.announcements.length})
          </TabsTrigger>
          <TabsTrigger value="submissions" className="text-xs font-semibold whitespace-nowrap">
            Submissions ({submissionsCount})
          </TabsTrigger>
          <TabsTrigger value="results" className="text-xs font-semibold whitespace-nowrap flex items-center gap-1">
            <Trophy className="h-3 w-3 text-amber-500" /> Results
          </TabsTrigger>
        </TabsList>

        {/* Teams Tab */}
        <TabsContent value="teams" className="mt-6 space-y-4">
          <Card className="border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold">Participating Teams</CardTitle>
              <CardDescription className="text-xs">
                Comprehensive directory of student teams, member profiles, and chosen tracks
              </CardDescription>
            </CardHeader>
            <CardContent>
              {hackathon.teams.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  No teams have been formed yet for this competition.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {hackathon.teams.map((team: any) => (
                    <div
                      key={team.id}
                      className="rounded-md border p-4 space-y-3 bg-muted/20 text-xs"
                    >
                      <div className="flex items-center justify-between border-b pb-2">
                        <div>
                          <h4 className="font-bold text-sm text-foreground">{team.name}</h4>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            Join Code: <strong>{team.joinCode}</strong>
                          </span>
                        </div>
                        {team.submission ? (
                          <span className="badge-pastel-emerald text-[10px] px-2 py-0.5 rounded-sm font-bold">
                            Submitted
                          </span>
                        ) : (
                          <span className="badge-pastel-amber text-[10px] px-2 py-0.5 rounded-sm font-bold">
                            In Progress
                          </span>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Team Members ({team.members.length} / {hackathon.maxTeamSize})
                        </span>
                        <ul className="space-y-1">
                          {team.members.map((m: any) => (
                            <li key={m.id} className="flex items-center justify-between text-muted-foreground">
                              <span className="flex items-center gap-1.5 text-foreground font-medium">
                                <Users className="h-3 w-3 text-muted-foreground" />
                                {m.user.name}
                                {m.role === "LEADER" && (
                                  <span className="badge-pastel-purple text-[9px] px-1 py-0.2 rounded-xs font-bold">
                                    Leader
                                  </span>
                                )}
                              </span>
                              <span className="text-[10px]">{m.user.collegeRollNo || m.user.email}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {team.trackPreference && (
                        <div className="pt-2 border-t flex items-center justify-between text-[11px]">
                          <span className="text-muted-foreground">Track:</span>
                          <span className="font-semibold text-foreground">{team.trackPreference}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Registrations & Desk Check-In Tab */}
        <TabsContent value="registrations" className="mt-6 space-y-4">
          <Card className="border bg-card">
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-sm font-bold">Desk Check-In &amp; Participant Roster</CardTitle>
                  <CardDescription className="text-xs">
                    Real-time verification and check-in for arriving participants
                  </CardDescription>
                </div>
                <div className="text-xs font-semibold text-muted-foreground">
                  Checked in: <strong className="text-foreground">{checkedInCount}</strong> of {hackathon.registrations.length}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <CheckInRoster registrations={hackathon.registrations} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Announcements Tab */}
        <TabsContent value="announcements" className="mt-6 space-y-4">
          <AnnouncementPoster hackathonId={hackathon.id} />

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Broadcast Archive ({hackathon.announcements.length})
            </h3>
            {hackathon.announcements.length === 0 ? (
              <Card className="border bg-card">
                <CardContent className="py-8 text-center text-xs text-muted-foreground">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Radio className="h-6 w-6 text-muted-foreground/60" />
                    <p className="font-semibold text-foreground">No announcements posted yet</p>
                    <p className="text-muted-foreground">
                      Use the broadcast tool above to send real-time updates and notifications to all participants.
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              hackathon.announcements.map((ann: any) => (
                <Card
                  key={ann.id}
                  className={ann.isPinned ? "border-primary/40 bg-primary/5 shadow-2xs" : "border bg-card"}
                >
                  <CardHeader className="p-4 pb-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {ann.isPinned && (
                          <span className="badge-pastel-rose text-[9px] font-bold px-1.5 py-0.5 rounded-sm flex items-center gap-1">
                            <Pin className="h-3 w-3" /> Pinned
                          </span>
                        )}
                        <CardTitle className="text-xs font-bold text-foreground">{ann.title}</CardTitle>
                      </div>
                      <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                        {formatDateTime(ann.createdAt)}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 pt-1 text-xs text-muted-foreground whitespace-pre-line leading-relaxed">
                    {ann.content}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Submissions Tab */}
        <TabsContent value="submissions" className="mt-6 space-y-4">
          <Card className="border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold">Project Submissions ({submissionsCount})</CardTitle>
              <CardDescription className="text-xs">
                Inspect working prototypes, GitHub source code, and live demo links submitted by student teams
              </CardDescription>
            </CardHeader>
            <CardContent>
              {submissionsCount === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  No project prototypes have been submitted yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {hackathon.teams
                    .filter((t: any) => Boolean(t.submission))
                    .map((team: any) => {
                      const sub = team.submission;

                      return (
                        <div key={team.id} className="rounded-md border p-4 space-y-3 bg-muted/20 text-xs">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="font-bold text-sm text-foreground">{sub.title}</h4>
                                {sub.track && (
                                  <span className="badge-pastel-blue text-[10px] px-2 py-0.5 rounded-sm font-bold">
                                    {sub.track}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-muted-foreground mt-0.5">{sub.tagline}</p>
                            </div>
                            <span className="badge-pastel-purple px-2 py-0.5 rounded-sm text-[11px] font-bold">
                              Team: {team.name}
                            </span>
                          </div>

                          <p className="text-muted-foreground line-clamp-3 leading-relaxed">{sub.description}</p>

                          <div className="flex flex-wrap items-center gap-3 pt-2 border-t text-[11px]">
                            {sub.repoUrl && (
                              <a href={sub.repoUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline flex items-center gap-1 font-semibold">
                                <Github className="h-3 w-3" /> GitHub Repo <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                            {sub.demoUrl && (
                              <a href={sub.demoUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline flex items-center gap-1 font-semibold">
                                <Globe2 className="h-3 w-3" /> Live Demo <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                            {sub.videoUrl && (
                              <a href={sub.videoUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline flex items-center gap-1 font-semibold">
                                <ExternalLink className="h-3 w-3" /> Video Demo
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Results & Winner Declaration Tab */}
        <TabsContent value="results" className="mt-6 space-y-4">
          <ResultsDeclarer
            hackathonId={hackathon.id}
            slug={hackathon.slug}
            currentResults={hackathon.results}
            prizes={(hackathon.prizes as any[]) || []}
            submissions={submissionsForResults}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
