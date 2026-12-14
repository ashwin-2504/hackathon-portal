"use client";

import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Search, CheckCircle2, Clock, X, Users, Building2 } from "lucide-react";
import { CheckInToggle } from "./checkin-toggle";

interface RegistrationItem {
  id: string;
  status: string;
  studentType: string;
  collegeName: string;
  user: {
    name: string | null;
    email: string | null;
    collegeRollNo?: string | null;
  };
  team?: {
    name: string;
  } | null;
}

interface Props {
  registrations: RegistrationItem[];
}

export function CheckInRoster({ registrations }: Props) {
  const [items, setItems] = useState<RegistrationItem[]>(registrations);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "CHECKED_IN" | "PENDING">("ALL");

  const handleStatusChange = (id: string, newStatus: string) => {
    setItems((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r))
    );
  };

  const filtered = useMemo(() => {
    return items.filter((reg) => {
      // Status filter
      if (statusFilter === "CHECKED_IN" && reg.status !== "CHECKED_IN") return false;
      if (statusFilter === "PENDING" && reg.status === "CHECKED_IN") return false;

      // Query filter
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      const name = (reg.user.name || "").toLowerCase();
      const email = (reg.user.email || "").toLowerCase();
      const prn = (reg.user.collegeRollNo || "").toLowerCase();
      const college = (reg.collegeName || "").toLowerCase();
      const team = (reg.team?.name || "").toLowerCase();

      return (
        name.includes(q) ||
        email.includes(q) ||
        prn.includes(q) ||
        college.includes(q) ||
        team.includes(q)
      );
    });
  }, [items, searchQuery, statusFilter]);

  const checkedInCount = items.filter((r) => r.status === "CHECKED_IN").length;
  const pendingCount = items.length - checkedInCount;

  return (
    <div className="space-y-4">
      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Search by participant, PRN, email, or team..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 text-xs h-8"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-muted/40 rounded-md border text-[11px] font-semibold self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setStatusFilter("ALL")}
            className={`px-2.5 py-1 rounded transition-colors ${
              statusFilter === "ALL"
                ? "bg-card text-foreground shadow-2xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("CHECKED_IN")}
            className={`px-2.5 py-1 rounded transition-colors ${
              statusFilter === "CHECKED_IN"
                ? "bg-card text-emerald-700 dark:text-emerald-300 shadow-2xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Checked In ({checkedInCount})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("PENDING")}
            className={`px-2.5 py-1 rounded transition-colors ${
              statusFilter === "PENDING"
                ? "bg-card text-amber-700 dark:text-amber-300 shadow-2xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Pending ({pendingCount})
          </button>
        </div>
      </div>

      {/* Roster Table */}
      <div className="rounded-md border overflow-x-auto bg-card">
        <Table>
          <TableHeader>
            <TableRow className="text-xs bg-muted/20">
              <TableHead className="py-2.5 px-3">Participant</TableHead>
              <TableHead className="py-2.5 px-3">Affiliation &amp; PRN</TableHead>
              <TableHead className="py-2.5 px-3">Team</TableHead>
              <TableHead className="py-2.5 px-3">Check-In Status</TableHead>
              <TableHead className="py-2.5 px-3 text-right">Desk Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-xs text-muted-foreground">
                  {searchQuery ? (
                    <div className="space-y-1">
                      <p>No participants match &ldquo;{searchQuery}&rdquo;</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSearchQuery("");
                          setStatusFilter("ALL");
                        }}
                        className="text-xs text-primary"
                      >
                        Reset search filter
                      </Button>
                    </div>
                  ) : (
                    "No registrations recorded yet."
                  )}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((reg) => (
                <TableRow key={reg.id} className="text-xs hover:bg-muted/30">
                  <TableCell className="py-2.5 px-3">
                    <div className="font-semibold text-foreground">{reg.user.name}</div>
                    <div className="text-[10px] text-muted-foreground">{reg.user.email}</div>
                  </TableCell>
                  <TableCell className="py-2.5 px-3">
                    <div className="flex items-center gap-1 font-medium">
                      {reg.studentType === "INTERNAL" ? (
                        <span className="badge-pastel-blue text-[9px] px-1.5 py-0.5 rounded-sm font-bold">
                          PREC
                        </span>
                      ) : (
                        <span className="badge-pastel-purple text-[9px] px-1.5 py-0.5 rounded-sm font-bold">
                          External
                        </span>
                      )}
                      <span className="truncate max-w-[140px] text-[11px]">{reg.collegeName}</span>
                    </div>
                    {reg.user.collegeRollNo && (
                      <span className="text-[10px] text-muted-foreground font-mono">
                        PRN: {reg.user.collegeRollNo}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="py-2.5 px-3">
                    {reg.team ? (
                      <span className="font-semibold text-foreground">{reg.team.name}</span>
                    ) : (
                      <span className="text-muted-foreground italic">Solo Participant</span>
                    )}
                  </TableCell>
                  <TableCell className="py-2.5 px-3">
                    {reg.status === "CHECKED_IN" ? (
                      <span className="badge-pastel-emerald text-[10px] px-2 py-0.5 rounded-sm font-bold flex items-center gap-1 w-fit">
                        <CheckCircle2 className="h-3 w-3" /> Checked In
                      </span>
                    ) : (
                      <span className="badge-pastel-amber text-[10px] px-2 py-0.5 rounded-sm font-bold flex items-center gap-1 w-fit">
                        <Clock className="h-3 w-3" /> Registered
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="py-2.5 px-3 text-right">
                    <CheckInToggle
                      registrationId={reg.id}
                      initialStatus={reg.status}
                      onStatusChange={(newStatus) => handleStatusChange(reg.id, newStatus)}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
