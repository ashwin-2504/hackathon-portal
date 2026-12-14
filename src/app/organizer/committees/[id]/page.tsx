import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
  ShieldCheck,
  Building2,
  ArrowLeft,
  Calendar,
  Settings,
  Plus,
  Mail,
  ExternalLink,
  Clock,
  CheckCircle2,
  Radio,
  FileText,
} from "lucide-react";
import { formatDate, formatDateTime } from "@/lib/utils";
import { AddMemberDialog } from "./add-member-dialog";
import { TransferOwnershipModal } from "./transfer-ownership-modal";
import { MemberRowActions } from "./member-row-actions";

interface PageProps {
  params: { id: string };
}

export default async function ManageCommitteePage({ params }: PageProps) {
  const session = await auth();
  if (!session?.user?.id && !session?.user?.email) {
    redirect(`/login?callbackUrl=/organizer/committees/${params.id}`);
  }

  const userId = session.user.id;
  let committee: any = null;

  try {
    committee = await db.committee.findUnique({
      where: { id: params.id },
      include: {
        members: {
          include: { user: true },
          orderBy: { role: "asc" }, // OWNER first, then CO_MANAGER, then COORDINATOR
        },
        hackathons: {
          include: {
            _count: { select: { registrations: true, teams: true, submissions: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });
  } catch (err) {
    console.warn("DB committee lookup error:", err);
  }

  if (!committee) {
    notFound();
  }

  const myMembership = committee.members.find((m: any) => m.userId === userId);

  if (!myMembership) {
    return (
      <div className="container max-w-lg py-20 px-4 text-center">
        <Card className="border p-8 space-y-4 shadow-sm">
          <h2 className="text-xl font-bold text-destructive">Access Restricted</h2>
          <p className="text-xs text-muted-foreground">
            You are not an authorized administrator of <strong>{committee.name}</strong>.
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

  const isOwner = myMembership.role === "OWNER";
  const isManager = myMembership.role === "OWNER" || myMembership.role === "CO_MANAGER";
  const ownerMember = committee.members.find((m: any) => m.role === "OWNER");

  const totalRegistrations = committee.hackathons.reduce(
    (acc: number, h: any) => acc + (h._count?.registrations || 0),
    0
  );
  const totalTeams = committee.hackathons.reduce(
    (acc: number, h: any) => acc + (h._count?.teams || 0),
    0
  );

  return (
    <div className="container max-w-6xl py-8 px-4 sm:px-8 space-y-8">
      {/* Navigation Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
        <Link href="/organizer/dashboard" className="hover:text-foreground flex items-center gap-1 transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" /> Department Hub
        </Link>
        <span>/</span>
        <span className="text-foreground font-semibold">{committee.name}</span>
      </div>

      {/* Enterprise Organization Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded bg-primary/10 border border-primary/20 text-primary flex items-center justify-center font-bold text-lg shrink-0">
            <Building2 className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                {committee.name}
              </h1>
              <span className="badge-pastel-blue text-[10px] font-bold px-2 py-0.5 rounded-sm">
                {committee.department || "Department"}
              </span>
              {committee.isVerified && (
                <span className="badge-pastel-emerald text-[10px] font-bold px-2 py-0.5 rounded-sm flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" /> Verified
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1">
                <Mail className="h-3 w-3" /> {committee.contactEmail}
              </span>
              <span>&bull;</span>
              <span>
                Your Role:{" "}
                <strong className="text-foreground font-semibold">
                  {myMembership.role === "OWNER"
                    ? "Owner"
                    : myMembership.role === "CO_MANAGER"
                    ? "Manager"
                    : "Coordinator"}
                </strong>
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isManager && (
            <Button asChild size="sm" className="gap-1.5 font-semibold text-xs shadow-xs">
              <Link href={`/organizer/hackathons/create?committeeId=${committee.id}`}>
                <Plus className="h-3.5 w-3.5" />
                Create Hackathon
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Operational Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border bg-card shadow-xs">
          <CardHeader className="p-4 pb-1">
            <CardDescription className="text-xs font-semibold">Committee Members</CardDescription>
            <CardTitle className="text-2xl font-black text-foreground">
              {committee.members.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
            Active Administrators
          </CardContent>
        </Card>

        <Card className="border bg-card shadow-xs">
          <CardHeader className="p-4 pb-1">
            <CardDescription className="text-xs font-semibold">Events Hosted</CardDescription>
            <CardTitle className="text-2xl font-black text-primary">
              {committee.hackathons.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
            Department Competitions
          </CardContent>
        </Card>

        <Card className="border bg-card shadow-xs">
          <CardHeader className="p-4 pb-1">
            <CardDescription className="text-xs font-semibold">Total Registrations</CardDescription>
            <CardTitle className="text-2xl font-black text-emerald-700 dark:text-emerald-300">
              {totalRegistrations}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
            Across {totalTeams} Teams
          </CardContent>
        </Card>

        <Card className="border bg-card shadow-xs">
          <CardHeader className="p-4 pb-1">
            <CardDescription className="text-xs font-semibold">Primary Head</CardDescription>
            <CardTitle className="text-base font-bold text-foreground truncate mt-1">
              {ownerMember?.user?.name || "Unassigned"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground truncate">
            {ownerMember?.user?.email || "No email"}
          </CardContent>
        </Card>
      </div>

      {/* Main Enterprise Tabs */}
      <Tabs defaultValue="members" className="w-full">
        <TabsList className="bg-muted/60 p-1">
          <TabsTrigger value="members" className="text-xs font-semibold gap-1.5">
            <Users className="h-3.5 w-3.5" />
            Members ({committee.members.length})
          </TabsTrigger>
          <TabsTrigger value="competitions" className="text-xs font-semibold gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            Hackathons ({committee.hackathons.length})
          </TabsTrigger>
          <TabsTrigger value="settings" className="text-xs font-semibold gap-1.5">
            <Settings className="h-3.5 w-3.5" />
            Settings &amp; Governance
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Members & Access Control */}
        <TabsContent value="members" className="mt-6 space-y-4">
          <Card className="border bg-card shadow-xs">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 gap-3 border-b">
              <div>
                <CardTitle className="text-sm font-bold text-foreground">
                  Access Control &amp; Roles
                </CardTitle>
                <CardDescription className="text-xs">
                  Manage faculty coordinators and student managers authorized to operate departmental events.
                </CardDescription>
              </div>
              {isManager && <AddMemberDialog committeeId={committee.id} />}
            </CardHeader>

            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="text-xs uppercase bg-muted/30">
                    <TableHead className="py-2.5 px-4">Member</TableHead>
                    <TableHead className="py-2.5 px-4">Department &amp; College</TableHead>
                    <TableHead className="py-2.5 px-4">Role</TableHead>
                    <TableHead className="py-2.5 px-4">Joined</TableHead>
                    <TableHead className="py-2.5 px-4 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {committee.members.map((m: any) => {
                    const roleBadgeClass =
                      m.role === "OWNER"
                        ? "badge-pastel-amber"
                        : m.role === "CO_MANAGER"
                        ? "badge-pastel-blue"
                        : "badge-pastel-emerald";

                    const roleLabel =
                      m.role === "OWNER"
                        ? "Owner"
                        : m.role === "CO_MANAGER"
                        ? "Manager"
                        : "Coordinator";

                    return (
                      <TableRow key={m.id} className="text-xs hover:bg-muted/20">
                        <TableCell className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <Avatar className="h-7 w-7 text-xs font-bold shrink-0">
                              <AvatarFallback className="bg-primary/10 text-primary text-[10px]">
                                {m.user.name?.slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-semibold text-foreground">{m.user.name}</p>
                              <p className="text-[11px] text-muted-foreground">{m.user.email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-3 px-4">
                          <p className="font-medium text-foreground">
                            {m.user.department || committee.department || "Engineering"}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate max-w-[200px]">
                            {m.user.collegeName}
                          </p>
                        </TableCell>
                        <TableCell className="py-3 px-4">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-sm text-[10px] font-bold ${roleBadgeClass}`}
                          >
                            {roleLabel}
                          </span>
                        </TableCell>
                        <TableCell className="py-3 px-4 text-[11px] text-muted-foreground">
                          {formatDate(m.joinedAt)}
                        </TableCell>
                        <TableCell className="py-3 px-4 text-right">
                          <MemberRowActions
                            committeeId={committee.id}
                            memberId={m.id}
                            currentRole={m.role}
                            isOwner={isOwner}
                            isSelf={m.userId === userId}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Hosted Competitions */}
        <TabsContent value="competitions" className="mt-6 space-y-4">
          <Card className="border bg-card shadow-xs">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 gap-2 border-b">
              <div>
                <CardTitle className="text-sm font-bold text-foreground">
                  Department Competitions &amp; Hackathons
                </CardTitle>
                <CardDescription className="text-xs">
                  All active, upcoming, and completed hackathons hosted under this committee.
                </CardDescription>
              </div>
              {isManager && (
                <Button asChild size="sm" variant="outline" className="text-xs font-semibold gap-1">
                  <Link href={`/organizer/hackathons/create?committeeId=${committee.id}`}>
                    <Plus className="h-3.5 w-3.5" /> New Competition
                  </Link>
                </Button>
              )}
            </CardHeader>
            <CardContent className="pt-4">
              {committee.hackathons.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground space-y-2">
                  <p>No hackathons have been hosted yet by this committee.</p>
                  {isManager && (
                    <Button asChild size="sm" className="text-xs font-semibold">
                      <Link href={`/organizer/hackathons/create?committeeId=${committee.id}`}>
                        Host First Hackathon
                      </Link>
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {committee.hackathons.map((h: any) => {
                    const statusBadge =
                      h.status === "HACKING_LIVE"
                        ? "badge-pastel-rose"
                        : h.status === "COMPLETED"
                        ? "badge-pastel-emerald"
                        : h.status === "REGISTRATION_OPEN"
                        ? "badge-pastel-blue"
                        : "badge-pastel-amber";

                    const statusDisplay =
                      h.status === "HACKING_LIVE"
                        ? "Live Now"
                        : h.status === "COMPLETED"
                        ? "Completed"
                        : h.status === "REGISTRATION_OPEN"
                        ? "Registration Open"
                        : h.status === "DRAFT"
                        ? "Draft"
                        : "Published";

                    return (
                      <div
                        key={h.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-lg border bg-muted/10 hover:bg-muted/20 transition-colors gap-3 text-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-sm text-foreground">{h.title}</h4>
                            <span className={`text-[10px] px-2 py-0.5 rounded-sm font-bold ${statusBadge}`}>
                              {statusDisplay}
                            </span>
                          </div>
                          <p className="text-muted-foreground text-[11px] flex flex-wrap items-center gap-2">
                            <span>{h._count.registrations} Registrations</span>
                            <span>&bull;</span>
                            <span>{h._count.teams} Teams</span>
                            <span>&bull;</span>
                            <span>{h._count.submissions} Submissions</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button asChild size="sm" variant="outline" className="text-xs font-semibold">
                            <Link href={`/organizer/hackathons/${h.id}`}>
                              Manage Console &rarr;
                            </Link>
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Settings & Governance */}
        <TabsContent value="settings" className="mt-6 space-y-6">
          <Card className="border bg-card shadow-xs">
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-sm font-bold">Committee Profile &amp; Details</CardTitle>
              <CardDescription className="text-xs">
                Metadata and contact information for this organizing committee.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="text-muted-foreground font-medium">Committee Name</span>
                  <p className="font-bold text-foreground mt-0.5">{committee.name}</p>
                </div>
                <div>
                  <span className="text-muted-foreground font-medium">Department</span>
                  <p className="font-bold text-foreground mt-0.5">{committee.department}</p>
                </div>
                <div>
                  <span className="text-muted-foreground font-medium">Official Contact Email</span>
                  <p className="font-bold text-foreground mt-0.5">{committee.contactEmail}</p>
                </div>
                <div>
                  <span className="text-muted-foreground font-medium">Identifier Slug</span>
                  <p className="font-bold font-mono text-foreground mt-0.5">/{committee.slug}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Primary Ownership Management */}
          <Card className="border bg-card shadow-xs">
            <CardHeader className="pb-3 border-b">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-sm font-bold">Committee Leadership</CardTitle>
                  <CardDescription className="text-xs">
                    Primary administrative owner with authority to manage roles and committee settings.
                  </CardDescription>
                </div>
                {isOwner && (
                  <TransferOwnershipModal
                    committeeId={committee.id}
                    currentOwnerId={userId}
                    members={committee.members.filter((m: any) => m.userId !== userId)}
                  />
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-2 text-xs">
              <div className="flex items-center gap-3 bg-muted/20 p-3 rounded-lg border">
                <Avatar className="h-9 w-9 text-xs font-bold">
                  <AvatarFallback className="bg-amber-500/20 text-amber-800 dark:text-amber-300">
                    {ownerMember?.user?.name?.slice(0, 2).toUpperCase() || "OW"}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-foreground">{ownerMember?.user?.name || "Unassigned"}</p>
                    <span className="badge-pastel-amber text-[9px] font-bold px-1.5 py-0.2 rounded-xs">
                      Primary Owner
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">{ownerMember?.user?.email}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
