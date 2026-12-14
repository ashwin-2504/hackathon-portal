import Link from "next/link";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/button";
import {
  Building2,
  LayoutDashboard,
  Award,
  CheckCircle2,
  Calendar,
} from "lucide-react";
import { HackathonCatalog } from "./hackathon-catalog";
import { auth } from "@/lib/auth";

async function getHackathons() {
  try {
    const hackathons = await db.hackathon.findMany({
      where: {
        status: {
          in: ["REGISTRATION_OPEN", "HACKING_LIVE", "PUBLISHED", "JUDGING", "COMPLETED", "ARCHIVED"],
        },
      },
      include: {
        committee: true,
        _count: {
          select: { registrations: true, teams: true },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (hackathons && hackathons.length > 0) {
      return hackathons;
    }
  } catch (e) {
    console.warn("DB query failed in home:", e);
  }
  return [];
}

export const revalidate = 10;

export default async function HomePage() {
  const [hackathons, session] = await Promise.all([
    getHackathons(),
    auth(),
  ]);

  const user = session?.user;
  const isInternal = user?.studentType === "INTERNAL" || user?.role === "FACULTY" || user?.role === "ADMIN";

  const activeCount = hackathons.filter(
    (h) => h.status === "REGISTRATION_OPEN" || h.status === "HACKING_LIVE"
  ).length;

  let totalPrizeSum = 0;
  let totalRegistrations = 0;
  hackathons.forEach((h) => {
    totalRegistrations += h._count?.registrations || 0;
    if (Array.isArray(h.prizes)) {
      h.prizes.forEach((p: any) => {
        const numeric = parseInt(String(p?.amount || "").replace(/[^0-9]/g, ""), 10);
        if (!isNaN(numeric) && numeric > 0) totalPrizeSum += numeric;
      });
    }
  });

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Formal Academic Masthead (Corporate Institutional Modernism) */}
      <section className="border-b border-border bg-muted/30 py-8">
        <div className="container px-4 sm:px-8 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left Masthead Text Block */}
            <div className="lg:col-span-8 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-primary text-primary-foreground rounded-xs">
                  PREC Loni Academic Directorate
                </span>
                <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                  Dean Academics &amp; R&amp;D Office
                </span>
                <span className="text-xs text-muted-foreground hidden sm:inline">&bull; Autonomous College</span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground font-serif">
                Collegiate Hackathons &amp; Competitions Directory
              </h1>

              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-2xl">
                Official repository for inter-collegiate engineering hackathons, departmental sprints, and prototype design challenges. Governed under Pravara Rural Education Society academic standards.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {user ? (
                  <>
                    <Button asChild variant="outline" size="sm" className="rounded-xs text-xs font-semibold no-underline h-8">
                      <Link href="/dashboard" className="flex items-center gap-1.5 no-underline">
                        <LayoutDashboard className="h-3.5 w-3.5 text-primary" />
                        {user.role === "FACULTY" ? "Faculty Console" : "My Dashboard"}
                      </Link>
                    </Button>
                    {isInternal && (
                      <Button asChild size="sm" className="rounded-xs text-xs font-bold no-underline h-8 bg-primary text-white hover:bg-primary/90">
                        <Link href="/organizer/dashboard" className="flex items-center gap-1.5 no-underline">
                          <Building2 className="h-3.5 w-3.5" />
                          Department Hub
                        </Link>
                      </Button>
                    )}
                  </>
                ) : (
                  <>
                    <Button asChild variant="outline" size="sm" className="rounded-xs text-xs font-semibold no-underline h-8">
                      <Link href="/login" className="no-underline">Sign In</Link>
                    </Button>
                    <Button asChild size="sm" className="rounded-xs text-xs font-bold no-underline h-8 bg-primary text-white hover:bg-primary/90">
                      <Link href="/register" className="no-underline">Register Account</Link>
                    </Button>
                  </>
                )}
                <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-medium pl-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  SPPU &amp; AICTE Activity Credit Recognized
                </span>
              </div>
            </div>

            {/* Right Summary Highlights Card */}
            <div className="lg:col-span-4 bg-card border border-border p-4 rounded-md space-y-3 shadow-2xs">
              <div className="border-b border-border pb-2 flex justify-between items-center">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Directory Telemetry
                </span>
                <span className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-xs">
                  Academic Year 2026-27
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="border-l-2 border-primary pl-2.5">
                  <div className="text-xl font-bold font-mono text-primary tabular-nums">
                    {String(activeCount).padStart(2, "0")}
                  </div>
                  <div className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                    Active Sprints
                  </div>
                </div>

                <div className="border-l-2 border-amber-600 pl-2.5">
                  <div className="text-xl font-bold font-mono text-amber-700 dark:text-amber-400 tabular-nums">
                    {totalPrizeSum > 0 ? `₹${totalPrizeSum.toLocaleString("en-IN")}` : `${totalRegistrations}`}
                  </div>
                  <div className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                    {totalPrizeSum > 0 ? "Sanctioned Grants" : "Total Registrations"}
                  </div>
                </div>

                <div className="border-l-2 border-slate-400 pl-2.5">
                  <div className="text-xl font-bold font-mono text-foreground tabular-nums">
                    10 Depts
                  </div>
                  <div className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                    Technical Chapters
                  </div>
                </div>

                <div className="border-l-2 border-emerald-600 pl-2.5">
                  <div className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                    Verified
                  </div>
                  <div className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                    On-Desk Verification
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Hackathon Directory & Filterable Catalog */}
      <main id="explore" className="container px-4 sm:px-8 max-w-7xl mx-auto py-8 flex-1">
        <HackathonCatalog initialHackathons={hackathons} />
      </main>
    </div>
  );
}
