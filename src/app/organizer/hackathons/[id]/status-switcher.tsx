"use client";

import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { updateHackathonStatus } from "@/app/actions/organizer";
import { HackathonStatus } from "@prisma/client";
import { isValidStatusTransition } from "@/lib/transitions";
import { toast } from "sonner";
import { Archive } from "lucide-react";

const ALL_STATUSES: HackathonStatus[] = [
  HackathonStatus.DRAFT,
  HackathonStatus.PUBLISHED,
  HackathonStatus.REGISTRATION_OPEN,
  HackathonStatus.HACKING_LIVE,
  HackathonStatus.JUDGING,
  HackathonStatus.COMPLETED,
  HackathonStatus.CANCELLED,
  HackathonStatus.ARCHIVED,
];

export function StatusSwitcher({
  hackathonId,
  currentStatus,
}: {
  hackathonId: string;
  currentStatus: HackathonStatus;
}) {
  const [status, setStatus] = useState<HackathonStatus>(currentStatus);
  const [isPending, setIsPending] = useState(false);

  const handleStatusChange = async (newStatus: HackathonStatus) => {
    if (newStatus === status) return;
    setIsPending(true);
    try {
      const res = await updateHackathonStatus(hackathonId, newStatus);
      if (res.error) {
        toast.error(res.error);
      } else {
        setStatus(newStatus);
        toast.success(`Hackathon transitioned to ${newStatus}`);
      }
    } catch {
      toast.error("Failed to update status.");
    } finally {
      setIsPending(false);
    }
  };

  const availableStatuses = ALL_STATUSES.filter(
    (st) => st === status || isValidStatusTransition(status, st)
  );

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground font-medium">Stage:</span>
      <Select
        value={status}
        onValueChange={(val) => handleStatusChange(val as HackathonStatus)}
        disabled={isPending}
      >
        <SelectTrigger className="h-9 w-44 text-xs font-semibold">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {availableStatuses.map((st) => (
            <SelectItem key={st} value={st} className="text-xs font-medium">
              {st}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {(status === HackathonStatus.COMPLETED || status === HackathonStatus.CANCELLED) && (
        <Button
          variant="outline"
          size="sm"
          className="h-9 text-xs font-semibold gap-1 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          onClick={() => handleStatusChange(HackathonStatus.ARCHIVED)}
          disabled={isPending}
        >
          <Archive className="h-3.5 w-3.5" />
          Archive Event
        </Button>
      )}

      {status === HackathonStatus.ARCHIVED && (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-300 dark:bg-slate-800 dark:text-slate-200">
          <Archive className="h-3.5 w-3.5 text-slate-500" /> Archived
        </span>
      )}
    </div>
  );
}
