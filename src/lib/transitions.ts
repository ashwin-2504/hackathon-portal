import { HackathonStatus } from "@prisma/client";

export const VALID_TRANSITIONS: Record<HackathonStatus, HackathonStatus[]> = {
  DRAFT: [HackathonStatus.PUBLISHED, HackathonStatus.CANCELLED],
  PUBLISHED: [HackathonStatus.REGISTRATION_OPEN, HackathonStatus.DRAFT, HackathonStatus.CANCELLED],
  REGISTRATION_OPEN: [HackathonStatus.HACKING_LIVE, HackathonStatus.CANCELLED],
  HACKING_LIVE: [HackathonStatus.JUDGING, HackathonStatus.CANCELLED],
  JUDGING: [HackathonStatus.COMPLETED, HackathonStatus.CANCELLED],
  COMPLETED: [HackathonStatus.ARCHIVED],
  CANCELLED: [HackathonStatus.ARCHIVED],
  ARCHIVED: [HackathonStatus.COMPLETED],
};

export function isValidStatusTransition(
  current: HackathonStatus,
  target: HackathonStatus
): boolean {
  if (current === target) return true;
  const allowed = VALID_TRANSITIONS[current] || [];
  return allowed.includes(target);
}
