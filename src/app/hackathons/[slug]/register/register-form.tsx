"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { registerForHackathon } from "@/app/actions/hackathon";
import { toast } from "sonner";
import {
  Users,
  UserPlus,
  UserCheck,
  Building2,
  ArrowRight,
} from "lucide-react";

interface RegisterFormProps {
  slug: string;
  allowSolo: boolean;
  tracks: Array<{ id?: string; name?: string; title?: string }>;
  user: {
    id: string;
    name: string;
    email: string;
    studentType: string;
    collegeName: string;
    department?: string | null;
  };
}

export function RegisterHackathonForm({ slug, allowSolo, tracks, user }: RegisterFormProps) {
  const router = useRouter();

  const [registrationType, setRegistrationType] = useState<"CREATE_TEAM" | "JOIN_TEAM" | "SOLO">(
    "CREATE_TEAM"
  );
  const [teamName, setTeamName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const defaultTrack = tracks?.[0]?.name || tracks?.[0]?.title || "Open Student Innovation";
  const [trackPreference, setTrackPreference] = useState(defaultTrack);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isExternal = user.studentType === "EXTERNAL";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const res = await registerForHackathon({
        slug,
        registrationType,
        teamName: teamName.trim(),
        joinCode: joinCode.trim().toUpperCase(),
        trackPreference,
      });

      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success("Successfully registered for the hackathon!");
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      toast.error("Registration failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* User Affiliation Badge Card */}
      <div className="flex items-center justify-between p-3.5 rounded-lg border bg-card shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Building2 className="h-4 w-4" />
          </div>
          <div>
            <p className="font-bold text-xs text-foreground">{user.collegeName}</p>
            <p className="text-[10px] text-muted-foreground">
              {isExternal ? "Outside University Student" : "PREC Loni Internal Student"} &bull;{" "}
              {user.department || "Engineering"}
            </p>
          </div>
        </div>
        <span
          className={`text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md ${
            isExternal ? "badge-pastel-purple" : "badge-pastel-emerald"
          }`}
        >
          {isExternal ? "Outside Participant" : "Internal"}
        </span>
      </div>

      <Card className="border shadow-sm bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold">Participation Format</CardTitle>
          <Tabs
            value={registrationType}
            onValueChange={(val: any) => setRegistrationType(val)}
            className="w-full pt-1"
          >
            <TabsList className={`grid w-full ${allowSolo ? "grid-cols-3" : "grid-cols-2"}`}>
              <TabsTrigger value="CREATE_TEAM" className="text-xs gap-1.5 font-semibold">
                <UserPlus className="h-3.5 w-3.5" />
                Create Team
              </TabsTrigger>
              <TabsTrigger value="JOIN_TEAM" className="text-xs gap-1.5 font-semibold">
                <Users className="h-3.5 w-3.5" />
                Join via Code
              </TabsTrigger>
              {allowSolo && (
                <TabsTrigger value="SOLO" className="text-xs gap-1.5 font-semibold">
                  <UserCheck className="h-3.5 w-3.5" />
                  Solo Participant
                </TabsTrigger>
              )}
            </TabsList>
          </Tabs>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {registrationType === "CREATE_TEAM" && (
              <div className="space-y-3 rounded-lg border bg-muted/20 p-4">
                <div className="space-y-1.5">
                  <Label htmlFor="teamName" className="text-xs font-semibold">Team Name *</Label>
                  <Input
                    id="teamName"
                    placeholder="e.g. PravaraPioneers, AgriBots"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    required
                    disabled={isSubmitting}
                    className="text-xs"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    A unique 6-character Join Code will be generated for your team members to join.
                  </p>
                </div>

                {tracks && tracks.length > 0 && (
                  <div className="space-y-1.5">
                    <Label htmlFor="track" className="text-xs font-semibold">Target Track / Problem Statement</Label>
                    <Select value={trackPreference} onValueChange={setTrackPreference} disabled={isSubmitting}>
                      <SelectTrigger id="track" className="text-xs">
                        <SelectValue placeholder="Select target track" />
                      </SelectTrigger>
                      <SelectContent>
                        {tracks.map((t, idx) => {
                          const trackName = t.name || t.title || `Track ${idx + 1}`;
                          return (
                            <SelectItem key={idx} value={trackName}>
                              {trackName}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            )}

            {registrationType === "JOIN_TEAM" && (
              <div className="space-y-2 rounded-lg border bg-muted/20 p-4">
                <Label htmlFor="joinCode" className="text-xs font-semibold">6-Digit Team Join Code *</Label>
                <Input
                  id="joinCode"
                  placeholder="e.g. PREC26"
                  className="font-mono uppercase tracking-widest text-sm font-bold"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  required
                  disabled={isSubmitting}
                />
                <p className="text-[10px] text-muted-foreground">
                  Ask your team leader for their 6-character code (can be a mix of Pravara & outside students).
                </p>
              </div>
            )}

            {registrationType === "SOLO" && (
              <Alert variant="warning">
                <AlertTitle className="text-xs font-bold">Solo Registration</AlertTitle>
                <AlertDescription>
                  You will be registered individually. You can assemble or join a team at any point before the competition begins.
                </AlertDescription>
              </Alert>
            )}



            <Button type="submit" className="w-full gap-2 font-bold text-xs mt-3 shadow-sm" disabled={isSubmitting}>
              {isSubmitting ? "Confirming..." : "Confirm Hackathon Entry"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
