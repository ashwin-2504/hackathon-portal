"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { checkInParticipant, revokeCheckIn } from "@/app/actions/organizer";
import { toast } from "sonner";
import { Check, UserCheck, RotateCcw } from "lucide-react";

export function CheckInToggle({
  registrationId,
  initialStatus,
  onStatusChange,
}: {
  registrationId: string;
  initialStatus: string;
  onStatusChange?: (newStatus: string) => void;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [isPending, setIsPending] = useState(false);

  const handleCheckIn = async () => {
    setIsPending(true);
    try {
      const res = await checkInParticipant(registrationId);
      if (res.error) {
        toast.error(res.error);
      } else {
        const nextStatus = res.status || "CHECKED_IN";
        setStatus(nextStatus);
        onStatusChange?.(nextStatus);
        if (res.alreadyCheckedIn) {
          toast.info("Participant was already checked in.");
        } else {
          toast.success("Student checked in successfully!");
        }
      }
    } catch {
      toast.error("Failed to check in participant.");
    } finally {
      setIsPending(false);
    }
  };

  const handleRevoke = async () => {
    if (!confirm("Are you sure you want to revoke this student's check-in?")) return;
    setIsPending(true);
    try {
      const res = await revokeCheckIn(registrationId);
      if (res.error) {
        toast.error(res.error);
      } else {
        const nextStatus = res.newStatus || "ACCEPTED";
        setStatus(nextStatus);
        onStatusChange?.(nextStatus);
        toast.warning("Check-in revoked.");
      }
    } catch {
      toast.error("Failed to revoke check-in.");
    } finally {
      setIsPending(false);
    }
  };

  const isCheckedIn = status === "CHECKED_IN";

  return (
    <div className="flex items-center justify-end gap-1.5">
      {isCheckedIn ? (
        <>
          <span className="badge-pastel-emerald text-[9px] font-bold px-2 py-0.5 rounded-sm flex items-center gap-1">
            <UserCheck className="h-3 w-3" />
            Checked In
          </span>
          <Button
            size="sm"
            variant="ghost"
            title="Revoke check-in"
            className="h-6 px-1.5 text-[10px] text-muted-foreground hover:text-destructive"
            onClick={handleRevoke}
            disabled={isPending}
          >
            <RotateCcw className="h-3 w-3" />
          </Button>
        </>
      ) : (
        <Button
          size="sm"
          className="h-7 px-2.5 text-xs font-semibold gap-1"
          onClick={handleCheckIn}
          disabled={isPending}
        >
          <Check className="h-3 w-3" />
          Check In
        </Button>
      )}
    </div>
  );
}
