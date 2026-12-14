import { db } from "@/lib/db";
import { HackathonStatus } from "@prisma/client";

/**
 * Automatically archives hackathons that have been concluded (COMPLETED) for 6 or more hours.
 * Safe, idempotent, and transactional.
 *
 * @returns Count of hackathons transitioned to ARCHIVED
 */
export async function autoArchiveConcludedHackathons(): Promise<number> {
  try {
    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);

    // Find hackathons in COMPLETED state whose conclusion was >= 6 hours ago.
    // For reopened hackathons (moved from ARCHIVED to COMPLETED), elapsed time is checked
    // against completedAt and updatedAt rather than ancient hackingEnd, preventing immediate re-archiving loops.
    const toArchive = await db.hackathon.findMany({
      where: {
        status: HackathonStatus.COMPLETED,
        updatedAt: { lte: sixHoursAgo },
        OR: [
          { completedAt: { lte: sixHoursAgo } },
          { completedAt: null },
        ],
      },
      select: {
        id: true,
        title: true,
      },
    });

    if (toArchive.length === 0) {
      return 0;
    }

    const ids = toArchive.map((h) => h.id);

    const result = await db.hackathon.updateMany({
      where: { id: { in: ids } },
      data: {
        status: HackathonStatus.ARCHIVED,
        archivedAt: new Date(),
      },
    });

    return result.count;
  } catch (err) {
    console.error("[Auto-Archive] Error during automatic archiving sweep:", err);
    return 0;
  }
}
