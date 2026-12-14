"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { addCommitteeMember } from "@/app/actions/committee";
import { CommitteeRole } from "@prisma/client";
import { toast } from "sonner";
import { UserPlus, ShieldCheck } from "lucide-react";

export function AddMemberDialog({ committeeId }: { committeeId: string }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<CommitteeRole>(CommitteeRole.CO_MANAGER);
  const [isPending, setIsPending] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsPending(true);
    try {
      const res = await addCommitteeMember(committeeId, email, role);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success("Member added to committee successfully!");
        setEmail("");
        setOpen(false);
      }
    } catch {
      toast.error("Failed to add member.");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5 text-xs font-semibold shadow-xs">
          <UserPlus className="h-3.5 w-3.5" />
          Add Member
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <form onSubmit={handleAdd}>
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Add Committee Member
            </DialogTitle>
            <DialogDescription className="text-xs">
              Grant administrative access to a registered student or faculty member.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4 text-xs">
            <div className="space-y-1.5">
              <Label htmlFor="member-email" className="font-semibold text-foreground">
                Email Address
              </Label>
              <Input
                id="member-email"
                type="email"
                placeholder="name@pravaraengg.org.in or registered email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isPending}
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="member-role" className="font-semibold text-foreground">
                Administrative Role
              </Label>
              <Select
                value={role}
                onValueChange={(val) => setRole(val as CommitteeRole)}
                disabled={isPending}
              >
                <SelectTrigger id="member-role" className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={CommitteeRole.CO_MANAGER}>
                    Manager (Event creation, submissions review, announcements)
                  </SelectItem>
                  <SelectItem value={CommitteeRole.COORDINATOR}>
                    Coordinator (Desk check-in &amp; registration operations)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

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
              type="submit"
              size="sm"
              disabled={isPending}
              className="text-xs font-semibold gap-1.5"
            >
              {isPending ? "Adding..." : "Add Member"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
