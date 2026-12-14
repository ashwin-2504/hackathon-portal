"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Calendar,
  MapPin,
  Users,
  Trophy,
  ArrowRight,
  Globe2,
  Lock,
  Search,
  X,
  Filter,
  Archive,
  RefreshCw,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

interface HackathonCatalogProps {
  initialHackathons: any[];
}

function getPrizeDetails(prizes: any) {
  if (!Array.isArray(prizes) || prizes.length === 0) {
    return {
      label: "1st Place Prize",
      amount: "₹25,000",
      pill: "Trophy & Merit",
    };
  }

  let totalSum = 0;
  let parsedCount = 0;

  for (const p of prizes) {
    if (typeof p?.amount === "string") {
      const numeric = parseInt(p.amount.replace(/[^0-9]/g, ""), 10);
      if (!isNaN(numeric) && numeric > 0) {
        totalSum += numeric;
        parsedCount++;
      }
    }
  }

  if (prizes.length > 1 && parsedCount > 1 && totalSum > 0) {
    const firstPrizeAmount = prizes[0]?.amount;
    return {
      label: "Total Prize Pool",
      amount: `₹${totalSum.toLocaleString("en-IN")}`,
      pill: firstPrizeAmount ? `1st: ${firstPrizeAmount}` : "Multi-Tier Awards",
    };
  }

  return {
    label: "1st Place Prize",
    amount: prizes[0]?.amount || "₹15,000",
    pill: "Trophy & Merit",
  };
}

export function HackathonCatalog({ initialHackathons }: HackathonCatalogProps) {
  const [search, setSearch] = useState("");
  const [audienceFilter, setAudienceFilter] = useState<"ALL" | "ALL_COLLEGES" | "INTERNAL_ONLY">("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [departmentFilter, setDepartmentFilter] = useState<string>("ALL");

  // Extract unique departments
  const departments = useMemo(() => {
    const set = new Set<string>();
    initialHackathons.forEach((h) => {
      if (h.department) set.add(h.department);
    });
    return Array.from(set).sort();
  }, [initialHackathons]);

  // Filter hackathons
  const filteredHackathons = useMemo(() => {
    return initialHackathons.filter((h) => {
      // Search text filter
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchesTitle = h.title?.toLowerCase().includes(query);
        const matchesTagline = h.tagline?.toLowerCase().includes(query);
        const matchesDept = h.department?.toLowerCase().includes(query);
        const matchesCommittee = h.committee?.name?.toLowerCase().includes(query);
        if (!matchesTitle && !matchesTagline && !matchesDept && !matchesCommittee) {
          return false;
        }
      }

      // Audience filter
      if (audienceFilter !== "ALL" && h.audience !== audienceFilter) {
        return false;
      }

      // Status filter
      if (statusFilter !== "ALL" && h.status !== statusFilter) {
        return false;
      }

      // Department filter
      if (departmentFilter !== "ALL" && h.department !== departmentFilter) {
        return false;
      }

      return true;
    });
  }, [initialHackathons, search, audienceFilter, statusFilter, departmentFilter]);

  const hasActiveFilters =
    search.trim() !== "" || audienceFilter !== "ALL" || statusFilter !== "ALL" || departmentFilter !== "ALL";

  const clearFilters = () => {
    setSearch("");
    setAudienceFilter("ALL");
    setStatusFilter("ALL");
    setDepartmentFilter("ALL");
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "HACKING_LIVE":
        return (
          <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-red-600 text-white border border-red-700 rounded-xs shadow-2xs animate-pulse">
            Live Sprint
          </span>
        );
      case "REGISTRATION_OPEN":
        return (
          <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-[#FDF2F2] border border-[#FECACA] text-[#8B0000] rounded-xs shadow-2xs">
            Registration Open
          </span>
        );
      case "PUBLISHED":
        return (
          <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] rounded-xs shadow-2xs">
            Upcoming
          </span>
        );
      case "JUDGING":
        return (
          <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-[#FAF5FF] border border-[#E9D5FF] text-[#6B21A8] rounded-xs shadow-2xs">
            Evaluation Active
          </span>
        );
      case "COMPLETED":
        return (
          <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-800 border border-slate-300 rounded-xs shadow-2xs">
            Concluded
          </span>
        );
      case "ARCHIVED":
        return (
          <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-slate-900 text-slate-200 border border-slate-700 rounded-xs shadow-2xs inline-flex items-center gap-1">
            <Archive className="h-3 w-3 text-slate-400" /> Archived
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters Console (Institutional Modernism) */}
      <div className="rounded-md border border-border bg-card p-4 sm:p-5 shadow-2xs space-y-4">
        {/* Top Row: Search Input & Segmented Eligibility Tabs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          {/* Search Input */}
          <div className="lg:col-span-6 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search by event title, department, or keyword (e.g. AI, Web, IoT)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 pr-10 h-10 rounded-xs bg-background border-border text-xs sm:text-sm focus:border-primary focus:ring-1 focus:ring-primary"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Formal Segmented Rectangular Eligibility Tabs (NO pills) */}
          <div className="lg:col-span-6 flex flex-wrap gap-1 bg-muted/50 p-1 border border-border rounded-xs">
            <button
              type="button"
              onClick={() => setAudienceFilter("ALL")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xs transition-colors ${
                audienceFilter === "ALL"
                  ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-background"
              }`}
            >
              All Competitions
            </button>
            <button
              type="button"
              onClick={() => setAudienceFilter("ALL_COLLEGES")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xs transition-colors inline-flex items-center gap-1 ${
                audienceFilter === "ALL_COLLEGES"
                  ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-background"
              }`}
            >
              <Globe2 className="h-3 w-3" />
              Open to All Colleges
            </button>
            <button
              type="button"
              onClick={() => setAudienceFilter("INTERNAL_ONLY")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xs transition-colors inline-flex items-center gap-1 ${
                audienceFilter === "INTERNAL_ONLY"
                  ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-background"
              }`}
            >
              <Lock className="h-3 w-3" />
              PREC Loni Exclusive
            </button>
          </div>
        </div>

        {/* Bottom Row: Dropdown Filters & Counter */}
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-12 gap-3 pt-3 border-t border-border items-center">
          {/* Department Selector */}
          <div className="lg:col-span-4">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
              Engineering Department
            </label>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Filter by department"
              className="h-9 w-full px-3 rounded-xs border border-border bg-background text-xs font-medium text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="ALL">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* Status Selector */}
          <div className="lg:col-span-4">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
              Competition Stage
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="h-9 w-full px-3 rounded-xs border border-border bg-background text-xs font-medium text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="ALL">All Stages</option>
              <option value="REGISTRATION_OPEN">Registration Open</option>
              <option value="HACKING_LIVE">Live Sprint</option>
              <option value="PUBLISHED">Upcoming</option>
              <option value="COMPLETED">Concluded</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>

          {/* Counter and Clear */}
          <div className="lg:col-span-4 flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-4">
            <div className="text-xs text-muted-foreground">
              <span>Showing: </span>
              <strong className="text-primary font-mono font-bold">{filteredHackathons.length}</strong>
              <span> of {initialHackathons.length} events</span>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/10 rounded-xs border border-primary/20 transition-colors"
              >
                <RefreshCw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Events Grid or Empty State */}
      {filteredHackathons.length === 0 ? (
        <Card className="border border-border p-12 text-center bg-card rounded-md">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xs bg-primary/10 text-primary mb-3">
            <Search className="h-5 w-5" />
          </div>
          <h3 className="font-bold text-base text-foreground font-serif">No hackathons match your query</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Try adjusting your search terms, changing the department filter, or resetting the eligibility criteria.
          </p>
          <Button
            type="button"
            onClick={clearFilters}
            className="mt-4 text-xs font-bold rounded-xs h-8 bg-primary text-white hover:bg-primary/90"
            size="sm"
          >
            Clear All Filters
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredHackathons.map((hackathon: any) => {
            const isLive = hackathon.status === "HACKING_LIVE";
            const prizeInfo = getPrizeDetails(hackathon.prizes);
            const isOpenToAll = hackathon.audience === "ALL_COLLEGES";

            return (
              <article
                key={hackathon.id}
                className="group flex flex-col justify-between overflow-hidden rounded-md border border-border bg-card shadow-2xs hover:border-primary transition-colors border-t-[3px] border-t-primary"
              >
                {/* Banner Image Container */}
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900">
                  <Image
                    src={
                      hackathon.bannerUrl ||
                      "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80"
                    }
                    alt={hackathon.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {/* Subtle top scrim for badge legibility */}
                  <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-transparent pointer-events-none" />

                  {/* Rectangular Badges (Capsule Exclusion Rule) */}
                  <div className="absolute top-2.5 left-2.5 z-10">
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-slate-900/90 text-white rounded-xs border border-slate-700 shadow-2xs inline-flex items-center gap-1">
                      {isOpenToAll ? (
                        <>
                          <Globe2 className="h-3 w-3 text-sky-400" />
                          <span>Open to All Colleges</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-3 w-3 text-amber-400" />
                          <span>PREC Loni Exclusive</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="absolute top-2.5 right-2.5 z-10">
                    {renderStatusBadge(hackathon.status)}
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                      <span className="text-primary truncate">{hackathon.department || "Engineering Dept"}</span>
                      <span>&bull;</span>
                      <span className="truncate text-muted-foreground/80">{hackathon.committee?.name}</span>
                    </div>

                    <h3 className="font-bold text-base leading-snug tracking-tight text-foreground group-hover:text-primary transition-colors">
                      <Link href={`/hackathons/${hackathon.slug}`} className="no-underline text-inherit">
                        {hackathon.title}
                      </Link>
                    </h3>

                    <p className="line-clamp-2 text-xs text-muted-foreground mt-1 leading-relaxed">
                      {hackathon.tagline}
                    </p>
                  </div>

                  {/* Institutional Inset Specification Box */}
                  <div className="bg-muted/40 border border-border p-3 rounded-xs space-y-2 text-xs mt-3">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-primary" /> Team Size:
                      </span>
                      <span className="font-semibold text-foreground">
                        {hackathon.minTeamSize}&ndash;{hackathon.maxTeamSize} Members
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-primary" /> Venue:
                      </span>
                      <span className="font-semibold text-foreground truncate ml-2 max-w-[170px]">
                        {hackathon.venue || "PREC Campus, Loni"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-primary" /> Sprint Date:
                      </span>
                      <span className="font-semibold text-foreground">{formatDate(hackathon.hackingStart)}</span>
                    </div>

                    <div className="flex items-center justify-between pt-1.5 border-t border-border">
                      <span className="text-muted-foreground flex items-center gap-1.5 font-bold">
                        <Trophy className="h-3.5 w-3.5 text-amber-600" /> {prizeInfo.label}:
                      </span>
                      <span className="font-mono font-bold text-primary tabular-nums">{prizeInfo.amount}</span>
                    </div>
                  </div>
                </div>

                {/* Card Action Row Footer */}
                <div className="px-5 py-3 bg-muted/20 border-t border-border flex items-center justify-between gap-3">
                  <span className="text-[11px] font-semibold text-muted-foreground">
                    {hackathon._count?.registrations || 0} Registered
                  </span>

                  <Button
                    asChild
                    size="sm"
                    className={`h-8 px-3.5 rounded-xs text-xs font-semibold no-underline ${
                      hackathon.status === "ARCHIVED"
                        ? "border-border text-foreground hover:bg-muted"
                        : "bg-primary text-white hover:bg-primary/90"
                    }`}
                    variant={isLive ? "destructive" : hackathon.status === "ARCHIVED" ? "outline" : "default"}
                  >
                    <Link
                      href={isLive ? `/hackathons/${hackathon.slug}/live` : `/hackathons/${hackathon.slug}`}
                      className="no-underline flex items-center gap-1"
                    >
                      <span>
                        {isLive
                          ? "Live Hack Portal"
                          : hackathon.status === "ARCHIVED"
                          ? "View Outcomes"
                          : hackathon.status === "COMPLETED"
                          ? "View Results"
                          : "Register Team"}
                      </span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
