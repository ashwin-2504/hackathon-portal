"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { transferCommitteeOwnership } from "@/app/actions/committee";
import { toast } from "sonner";
import { ArrowRightLeft, ShieldAlert } from "lucide-react";

export function TransferOwnershipModal({
  committeeId,
  currentOwnerId,
  members,
}: {
  committeeId: string;
  currentOwnerId: string;
  members: any[];
}) {
  const [open, setOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(members[0]?.userId || "");
  const [isPending, setIsPending] = useState(false);

  const handleTransfer = async () => {
    if (!selectedUserId) {
      toast.error("Please select an active member to transfer ownership to.");
      return;
    }

    setIsPending(true);
    try {
      const res = await transferCommitteeOwnership(committeeId, selectedUserId);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success("Committee ownership transferred successfully!");
        setOpen(false);
      }
    } catch {
      toast.error("Failed to transfer ownership.");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 text-xs font-semibold">
          <ArrowRightLeft className="h-3.5 w-3.5" />
          Transfer Ownership
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            Transfer Committee Ownership
          </DialogTitle>
          <DialogDescription className="text-xs">
            Transfer the primary ownership role of this committee to another active member. You will automatically become a Manager with continued operational access.
          </DialogDescription>
        </DialogHeader>

        {members.length === 0 ? (
          <p className="text-xs text-muted-foreground italic py-2">
            No other members found in this committee. Add another member first before transferring leadership.
          </p>
        ) : (
          <div className="space-y-3 py-3 text-xs">
            <label className="font-semibold text-foreground">Select New Primary Owner:</label>
            <Select
              value={selectedUserId}
              onValueChange={setSelectedUserId}
              disabled={isPending}
            >
              <SelectTrigger className="text-xs">
                <SelectValue placeholder="Select member" />
              </SelectTrigger>
              <SelectContent>
                {members.map((m: any) => (
                  <SelectItem key={m.userId} value={m.userId}>
                    {m.user?.name || "Member"} ({m.user?.email || ""}) &mdash; Currently {m.role === "CO_MANAGER" ? "Manager" : "Coordinator"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOpen(false)}
            disabled={isPending}
            className="text-xs"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleTransfer}
            disabled={isPending || members.length === 0}
            className="text-xs font-semibold"
          >
            {isPending ? "Transferring..." : "Confirm Transfer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
