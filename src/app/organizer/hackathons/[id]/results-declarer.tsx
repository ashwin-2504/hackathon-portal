"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Trophy, Award, CheckCircle2, AlertCircle, RefreshCw, Sparkles, Send } from "lucide-react";
import { declareHackathonResults, DeclaredWinner } from "@/app/actions/organizer";
import { formatDateTime } from "@/lib/utils";

interface SubmissionSummary {
  teamId: string;
  teamName: string;
  projectTitle: string;
  track?: string;
}

interface PrizeConfig {
  title: string;
  amount?: string;
  perks?: string;
}

interface ResultsDeclarerProps {
  hackathonId: string;
  slug: string;
  currentResults: {
    declaredBy: { id: string; name: string; role: string };
    declaredAt: string;
    remarks: string;
    winners: DeclaredWinner[];
  } | null;
  prizes: PrizeConfig[];
  submissions: SubmissionSummary[];
}

export function ResultsDeclarer({
  hackathonId,
  currentResults,
  prizes,
  submissions,
}: ResultsDeclarerProps) {
  const router = useRouter();
  const [results, setResults] = useState(currentResults);
  const [isEditing, setIsEditing] = useState(!currentResults);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Default award categories based on hackathon prize config or defaults
  const awardTitles =
    prizes && prizes.length > 0
      ? prizes.map((p) => p.title)
      : ["Grand Champion Award", "1st Runner Up Award", "Best Technical Innovation"];

  const [selections, setSelections] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    if (currentResults?.winners) {
      currentResults.winners.forEach((w) => {
        initial[w.awardTitle] = w.teamId;
      });
    }
    return initial;
  });

  const [remarks, setRemarks] = useState(
    currentResults?.remarks ||
      "The departmental organizing committee has reviewed all working prototypes and finalized the official competition results."
  );

  const handleSelectWinner = (awardTitle: string, teamId: string) => {
    setSelections((prev) => ({ ...prev, [awardTitle]: teamId }));
  };

  const handleDeclare = async () => {
    const winnersList: DeclaredWinner[] = [];

    for (const [awardTitle, teamId] of Object.entries(selections)) {
      if (!teamId || teamId === "none") continue;
      const sub = submissions.find((s) => s.teamId === teamId);
      if (sub) {
        const prizeMatch = prizes?.find((p) => p.title === awardTitle);
        winnersList.push({
          awardTitle,
          teamId: sub.teamId,
          teamName: sub.teamName,
          projectTitle: sub.projectTitle,
          prizeAmount: prizeMatch?.amount,
        });
      }
    }

    if (winnersList.length === 0) {
      toast.error("Please designate at least one winning team.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await declareHackathonResults({
        hackathonId,
        winners: winnersList,
        remarks,
      });

      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success("Competition results officially declared!");
        setResults({
          declaredBy: { id: "", name: "Committee Managers", role: "CO_MANAGER" },
          declaredAt: new Date().toISOString(),
          remarks,
          winners: winnersList,
        });
        setIsEditing(false);
        router.refresh();
      }
    } catch {
      toast.error("Failed to declare results.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Existing Declared Results Banner */}
      {results && !isEditing ? (
        <Card className="border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <CardTitle className="text-base font-bold text-foreground">
                  Official Results Declared
                </CardTitle>
                <span className="badge-pastel-emerald text-[10px] px-2 py-0.5 rounded-sm font-bold">
                  Completed
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(true)}
                className="text-xs gap-1 font-semibold"
              >
                <RefreshCw className="h-3 w-3" /> Update Results
              </Button>
            </div>
            <CardDescription className="text-xs">
              Declared by <strong>{results.declaredBy?.name || "Committee"}</strong> ({results.declaredBy?.role || "CO_MANAGER"}) on{" "}
              {formatDateTime(results.declaredAt)}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-md border bg-card p-3 text-xs leading-relaxed text-muted-foreground italic">
              &ldquo;{results.remarks}&rdquo;
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {results.winners.map((w, idx) => (
                <div
                  key={idx}
                  className="rounded-md border bg-card p-3.5 space-y-1.5 shadow-2xs relative overflow-hidden"
                >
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
          </CardContent>
        </Card>
      ) : null}

      {/* Result Declaration Form */}
      {isEditing ? (
        <Card className="border bg-card shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-primary" />
                <CardTitle className="text-base font-bold text-foreground">
                  Manager Result Declaration
                </CardTitle>
              </div>
              {currentResults && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsEditing(false)}
                  className="text-xs font-semibold"
                >
                  Cancel
                </Button>
              )}
            </div>
            <CardDescription className="text-xs leading-relaxed">
              Any of the committee managers can finalize the event results by selecting winning teams from project
              submissions. This will mark the event as <strong>Completed</strong> and post an official announcement.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {submissions.length === 0 ? (
              <div className="rounded-md border border-dashed p-6 text-center text-xs text-muted-foreground">
                <AlertCircle className="h-5 w-5 text-amber-500 mx-auto mb-2" />
                No project submissions have been received yet for this competition. Teams must submit their projects
                before winners can be designated.
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Designate Award Winners
                  </Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {awardTitles.map((title) => (
                      <div key={title} className="rounded-md border p-3.5 bg-muted/20 space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                            <Award className="h-3.5 w-3.5 text-primary" />
                            {title}
                          </Label>
                        </div>
                        <Select
                          value={selections[title] || "none"}
                          onValueChange={(val) => handleSelectWinner(title, val)}
                          disabled={isSubmitting}
                        >
                          <SelectTrigger className="text-xs bg-card">
                            <SelectValue placeholder="Select winning team..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">-- Select Winning Team --</SelectItem>
                            {submissions.map((sub) => (
                              <SelectItem key={sub.teamId} value={sub.teamId}>
                                {sub.teamName} &bull; {sub.projectTitle} {sub.track ? `(${sub.track})` : ""}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="remarks" className="text-xs font-bold">
                    Official Committee Remarks & Congratulations
                  </Label>
                  <Textarea
                    id="remarks"
                    rows={3}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Provide a congratulatory note, committee evaluation summary, or concluding remarks..."
                    className="text-xs"
                    disabled={isSubmitting}
                  />
                </div>

                <Button
                  onClick={handleDeclare}
                  disabled={isSubmitting || submissions.length === 0}
                  className="w-full gap-2 font-bold text-xs sm:text-sm shadow-xs"
                >
                  <Sparkles className="h-4 w-4" />
                  {isSubmitting ? "Publishing Results..." : "Declare Results & Conclude Competition"}
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
