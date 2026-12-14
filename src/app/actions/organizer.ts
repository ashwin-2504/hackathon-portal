"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { HackathonStatus, LocationType, RegistrationStatus, HackathonAudience, CommitteeRole, AnnouncementCategory } from "@prisma/client";
import {
  requireAuthUser,
  requireCommitteeRole,
  requireHackathonOrganizer,
  isValidStatusTransition,
} from "@/lib/auth-guards";

export interface CreateHackathonParams {
  committeeId: string;
  title: string;
  slug: string;
  tagline: string;
  description: string;
  bannerUrl?: string;
  logoUrl?: string;
  department: string;
  audience: HackathonAudience;
  themeColor: string;
  heroLayout: string;
  locationType: LocationType;
  venue?: string;
  allowSolo: boolean;
  allowInterCollegeTeams: boolean;
  requireCollegeId: boolean;
  requireGithub: boolean;
  discordUrl?: string;
  wifiDetails?: string;
  registrationStart: string;
  registrationEnd: string;
  hackingStart: string;
  hackingEnd: string;
  minTeamSize: number;
  maxTeamSize: number;
  tracks: Array<{ id: string; name: string; description: string; sponsor?: string; prize?: string; mentor?: string }>;
  prizes: Array<{ title: string; amount: string; perks?: string; rank?: number }>;
  scheduleMilestones: Array<{ day: string; time: string; title: string; description: string; phase?: string }>;
  customQuestions?: Array<{ id: string; label: string; type: string; required: boolean; options?: string[] }>;
  rules?: string;
  faqs?: Array<{ q: string; a: string }>;
}

export async function createHackathon(data: CreateHackathonParams) {
  // Must be OWNER or CO_MANAGER in the specified committee
  const { error, user } = await requireCommitteeRole(data.committeeId, [
    CommitteeRole.OWNER,
    CommitteeRole.CO_MANAGER,
  ]);
  if (error || !user) {
    return { error: error || "Unauthorized. You must be an Owner or Co-Manager of this committee." };
  }

  // Validate dates
  const regStart = new Date(data.registrationStart);
  const regEnd = new Date(data.registrationEnd);
  const hackStart = new Date(data.hackingStart);
  const hackEnd = new Date(data.hackingEnd);

  if (isNaN(regStart.getTime()) || isNaN(regEnd.getTime()) || isNaN(hackStart.getTime()) || isNaN(hackEnd.getTime())) {
    return { error: "Invalid timeline dates provided." };
  }

  if (regEnd <= regStart) {
    return { error: "Registration end date must be after registration start date." };
  }

  if (hackEnd <= hackStart) {
    return { error: "Hacking end date must be after hacking start date." };
  }

  const cleanSlug = data.slug.toLowerCase().trim().replace(/[^a-z0-9-]/g, "-");

  try {
    const existing = await db.hackathon.findUnique({
      where: { slug: cleanSlug },
    });

    if (existing) {
      return { error: "A hackathon with this slug or URL already exists. Please choose another." };
    }

    const minTeam = Math.max(1, Number(data.minTeamSize) || 1);
    const maxTeam = Math.max(minTeam, Number(data.maxTeamSize) || 4);

    const hackathon = await db.hackathon.create({
      data: {
        committeeId: data.committeeId,
        title: data.title.trim(),
        slug: cleanSlug,
        tagline: data.tagline.trim(),
        description: data.description.trim(),
        bannerUrl:
          data.bannerUrl ||
          "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80",
        logoUrl: data.logoUrl,
        department: data.department || "Computer Engineering",
        audience: data.audience || HackathonAudience.ALL_COLLEGES,
        themeColor: data.themeColor || "sapphire",
        heroLayout: data.heroLayout || "standard",
        locationType: data.locationType || LocationType.IN_PERSON,
        venue: data.venue || "Central Computing Facility, PREC Campus, Loni",
        allowSolo: Boolean(data.allowSolo),
        allowInterCollegeTeams: Boolean(data.allowInterCollegeTeams),
        requireCollegeId: Boolean(data.requireCollegeId),
        requireGithub: Boolean(data.requireGithub),
        discordUrl: data.discordUrl,
        wifiDetails: data.wifiDetails,
        registrationStart: regStart,
        registrationEnd: regEnd,
        hackingStart: hackStart,
        hackingEnd: hackEnd,
        minTeamSize: minTeam,
        maxTeamSize: maxTeam,
        status: HackathonStatus.DRAFT, // Canonical start in DRAFT
        tracks: data.tracks || [],
        prizes: data.prizes || [],
        scheduleMilestones: data.scheduleMilestones || [],
        customQuestions: data.customQuestions || [],
        rules: data.rules,
        faqs: data.faqs || [],
      },
    });

    revalidatePath("/organizer/dashboard");
    revalidatePath("/");

    return { success: true, slug: hackathon.slug, id: hackathon.id };
  } catch (err: any) {
    console.error("Create hackathon error:", err);
    return { error: err.message || "Failed to create hackathon." };
  }
}

export async function updateHackathonStatus(hackathonId: string, targetStatus: HackathonStatus) {
  // Only Committee OWNER or CO_MANAGER (or platform ADMIN) can alter event lifecycle
  const { error, hackathon } = await requireHackathonOrganizer(hackathonId, [
    CommitteeRole.OWNER,
    CommitteeRole.CO_MANAGER,
  ]);
  if (error || !hackathon) {
    return { error: error || "Unauthorized. You cannot alter this hackathon's status." };
  }

  // Canonical transition enforcement
  if (!isValidStatusTransition(hackathon.status, targetStatus)) {
    return {
      error: `Invalid transition: Cannot move event directly from ${hackathon.status} to ${targetStatus}.`,
    };
  }

  try {
    const updateData: {
      status: HackathonStatus;
      completedAt?: Date;
      archivedAt?: Date;
    } = { status: targetStatus };

    if (targetStatus === HackathonStatus.COMPLETED) {
      updateData.completedAt = new Date();
    } else if (targetStatus === HackathonStatus.ARCHIVED) {
      updateData.archivedAt = new Date();
    }

    await db.hackathon.update({
      where: { id: hackathonId },
      data: updateData,
    });

    revalidatePath("/organizer/dashboard");
    revalidatePath(`/organizer/hackathons/${hackathonId}`);
    if (hackathon.slug) {
      revalidatePath(`/hackathons/${hackathon.slug}`);
      revalidatePath(`/hackathons/${hackathon.slug}/live`);
    }
    revalidatePath("/");

    return { success: true, newStatus: targetStatus };
  } catch (err: any) {
    return { error: err.message || "Failed to update status." };
  }
}

export async function archiveHackathon(hackathonId: string) {
  return updateHackathonStatus(hackathonId, HackathonStatus.ARCHIVED);
}


/**
 * Idempotent venue desk check-in operation (WF-11 / WF-13 / AT-13)
 */
export async function checkInParticipant(registrationId: string) {
  const reg = await db.registration.findUnique({
    where: { id: registrationId },
    select: {
      id: true,
      hackathonId: true,
      status: true,
      hackathon: {
        select: { status: true, slug: true },
      },
    },
  });

  if (!reg) {
    return { error: "Registration pass not found." };
  }

  const { error } = await requireHackathonOrganizer(reg.hackathonId);
  if (error) return { error };

  if (
    reg.hackathon.status !== HackathonStatus.REGISTRATION_OPEN &&
    reg.hackathon.status !== HackathonStatus.HACKING_LIVE
  ) {
    return {
      error: `Check-in is only permitted during REGISTRATION_OPEN or HACKING_LIVE stages (current status: ${reg.hackathon.status}).`,
    };
  }

  if (reg.status === RegistrationStatus.CHECKED_IN) {
    return { success: true, alreadyCheckedIn: true, status: RegistrationStatus.CHECKED_IN };
  }

  if (reg.status !== RegistrationStatus.ACCEPTED) {
    return {
      error: `Participant registration must be ACCEPTED to check in (current status: ${reg.status}).`,
    };
  }

  try {
    await db.registration.update({
      where: { id: registrationId },
      data: { status: RegistrationStatus.CHECKED_IN },
    });

    revalidatePath(`/organizer/hackathons/${reg.hackathonId}`);
    if (reg.hackathon.slug) {
      revalidatePath(`/hackathons/${reg.hackathon.slug}`);
    }
    return { success: true, alreadyCheckedIn: false, status: RegistrationStatus.CHECKED_IN };
  } catch (err: any) {
    return { error: err.message || "Failed to check in participant." };
  }
}

/**
 * Scan & verify participant QR code pass at check-in desk
 */
export async function verifyAndCheckInByQRCode(hackathonId: string, qrCodeSecret: string) {
  const { error, user, hackathon } = await requireHackathonOrganizer(hackathonId);
  if (error || !user || !hackathon) {
    return { error: error || "Unauthorized. Only event organizers or coordinators can check in attendees." };
  }

  if (
    hackathon.status !== HackathonStatus.REGISTRATION_OPEN &&
    hackathon.status !== HackathonStatus.HACKING_LIVE
  ) {
    return {
      error: `Check-in desk is only active during REGISTRATION_OPEN or HACKING_LIVE stages (current stage: ${hackathon.status}).`,
    };
  }

  const reg = await db.registration.findFirst({
    where: {
      hackathonId,
      qrCodeSecret: qrCodeSecret.trim(),
    },
    include: {
      user: {
        select: { id: true, name: true, email: true, collegeRollNo: true },
      },
      team: {
        select: { id: true, name: true },
      },
    },
  });

  if (!reg) {
    return { error: "Invalid QR pass code. No registration found for this hackathon." };
  }

  if (reg.status === RegistrationStatus.CHECKED_IN) {
    return {
      success: true,
      alreadyCheckedIn: true,
      status: RegistrationStatus.CHECKED_IN,
      registration: {
        id: reg.id,
        userName: reg.user.name,
        userEmail: reg.user.email,
        teamName: reg.team?.name,
      },
    };
  }

  if (reg.status !== RegistrationStatus.ACCEPTED) {
    return {
      error: `Participant registration status is ${reg.status}. Only ACCEPTED registrations can be checked in.`,
    };
  }

  try {
    const now = new Date();
    await db.registration.update({
      where: { id: reg.id },
      data: { status: RegistrationStatus.CHECKED_IN },
    });

    revalidatePath(`/organizer/hackathons/${hackathonId}`);
    if (hackathon.slug) {
      revalidatePath(`/hackathons/${hackathon.slug}`);
      revalidatePath(`/hackathons/${hackathon.slug}/live`);
    }

    return {
      success: true,
      alreadyCheckedIn: false,
      status: RegistrationStatus.CHECKED_IN,
      checkedInAt: now,
      registration: {
        id: reg.id,
        userName: reg.user.name,
        userEmail: reg.user.email,
        teamName: reg.team?.name,
      },
    };
  } catch (err: any) {
    return { error: err.message || "Failed to process QR check-in." };
  }
}

export async function deleteAnnouncement(hackathonId: string, announcementId: string) {
  const { error, hackathon } = await requireHackathonOrganizer(hackathonId);
  if (error || !hackathon) {
    return { error: error || "Unauthorized. Only event organizers can delete announcements." };
  }

  const announcement = await db.announcement.findUnique({
    where: { id: announcementId },
    select: { id: true, hackathonId: true },
  });

  if (!announcement || announcement.hackathonId !== hackathonId) {
    return { error: "Announcement not found for this hackathon." };
  }

  try {
    await db.announcement.delete({
      where: { id: announcementId },
    });

    revalidatePath(`/organizer/hackathons/${hackathonId}`);
    if (hackathon.slug) {
      revalidatePath(`/hackathons/${hackathon.slug}`);
      revalidatePath(`/hackathons/${hackathon.slug}/live`);
    }
    revalidatePath("/hackathons");

    return { success: true };
  } catch (err: any) {
    return { error: err.message || "Failed to delete announcement." };
  }
}

export async function togglePinAnnouncement(hackathonId: string, announcementId: string) {
  const { error, hackathon } = await requireHackathonOrganizer(hackathonId);
  if (error || !hackathon) {
    return { error: error || "Unauthorized. Only event organizers can update announcements." };
  }

  const announcement = await db.announcement.findUnique({
    where: { id: announcementId },
    select: { id: true, hackathonId: true, isPinned: true },
  });

  if (!announcement || announcement.hackathonId !== hackathonId) {
    return { error: "Announcement not found for this hackathon." };
  }

  try {
    const updated = await db.announcement.update({
      where: { id: announcementId },
      data: { isPinned: !announcement.isPinned },
    });

    revalidatePath(`/organizer/hackathons/${hackathonId}`);
    if (hackathon.slug) {
      revalidatePath(`/hackathons/${hackathon.slug}`);
      revalidatePath(`/hackathons/${hackathon.slug}/live`);
    }
    revalidatePath("/hackathons");

    return { success: true, isPinned: updated.isPinned };
  } catch (err: any) {
    return { error: err.message || "Failed to toggle announcement pin status." };
  }
}

export async function revokeCheckIn(registrationId: string) {
  const reg = await db.registration.findUnique({
    where: { id: registrationId },
    select: { id: true, hackathonId: true },
  });

  if (!reg) return { error: "Registration not found." };

  const { error } = await requireHackathonOrganizer(reg.hackathonId, [
    CommitteeRole.OWNER,
    CommitteeRole.CO_MANAGER,
  ]);
  if (error) return { error };

  try {
    await db.registration.update({
      where: { id: registrationId },
      data: { status: RegistrationStatus.ACCEPTED },
    });

    revalidatePath(`/organizer/hackathons/${reg.hackathonId}`);
    return { success: true, newStatus: RegistrationStatus.ACCEPTED };
  } catch (err: any) {
    return { error: err.message || "Failed to revoke check-in." };
  }
}

export interface DeclaredWinner {
  awardTitle: string;
  teamId: string;
  teamName: string;
  projectTitle?: string;
  prizeAmount?: string;
  remarks?: string;
}

/**
 * Official Results Declaration (WF-17)
 * Results are declared directly by any of the committee managers (OWNER or CO_MANAGER).
 */
export async function declareHackathonResults(data: {
  hackathonId: string;
  winners: DeclaredWinner[];
  remarks?: string;
}) {
  const { error, user, membership, hackathon } = await requireHackathonOrganizer(
    data.hackathonId,
    [CommitteeRole.OWNER, CommitteeRole.CO_MANAGER]
  );
  if (error || !user || !hackathon) {
    return { error: error || "Unauthorized to declare results. You must be a committee manager." };
  }

  if (!data.winners || data.winners.length === 0) {
    return { error: "Please designate at least one award winner before declaring results." };
  }

  // Canonical lifecycle stage verification (JUDGING, HACKING_LIVE, or COMPLETED for updates/typo fixes)
  if (
    hackathon.status !== HackathonStatus.JUDGING &&
    hackathon.status !== HackathonStatus.HACKING_LIVE &&
    hackathon.status !== HackathonStatus.COMPLETED
  ) {
    return {
      error: `Cannot declare results while competition is in ${hackathon.status} stage. The event must be in JUDGING, HACKING_LIVE, or COMPLETED stage.`,
    };
  }

  // Verify winning teams belong to this hackathon
  const teamIds = data.winners.map((w) => w.teamId);
  const validTeams = await db.team.findMany({
    where: { id: { in: teamIds }, hackathonId: data.hackathonId },
    select: { id: true },
  });
  if (validTeams.length !== teamIds.length) {
    return { error: "One or more designated winning teams do not belong to this competition." };
  }

  const resultsPayload = {
    declaredBy: {
      id: user.id,
      name: user.name || user.email,
      role: membership?.role || "CO_MANAGER",
    },
    declaredAt: new Date().toISOString(),
    remarks:
      data.remarks?.trim() ||
      "The committee managers have reviewed all project submissions and finalized the official competition results.",
    winners: data.winners,
  };

  try {
    await db.$transaction(async (tx) => {
      // 1. Update hackathon results and finalize stage to COMPLETED
      await tx.hackathon.update({
        where: { id: data.hackathonId },
        data: {
          results: resultsPayload as any,
          status: HackathonStatus.COMPLETED,
          ...(hackathon.status !== HackathonStatus.COMPLETED ? { completedAt: new Date() } : {}),
        },
      });

      // 2. Post an official pinned announcement
      const winnerListSummary = data.winners
        .map(
          (w) =>
            `• **${w.awardTitle}**: Team "${w.teamName}" ${w.projectTitle ? `(${w.projectTitle})` : ""}`
        )
        .join("\n");

      await tx.announcement.create({
        data: {
          hackathonId: data.hackathonId,
          title: "Official Competition Results Declared!",
          content: `${resultsPayload.remarks}\n\n**Honored Teams & Winners:**\n${winnerListSummary}\n\nCongratulations to all participants for their exemplary effort and innovative projects!`,
          isPinned: true,
          category: AnnouncementCategory.GENERAL,
        },
      });
    });

    revalidatePath(`/organizer/hackathons/${data.hackathonId}`);
    revalidatePath(`/hackathons/${hackathon.slug}`);
    revalidatePath("/dashboard");
    revalidatePath("/");

    return { success: true };
  } catch (err: any) {
    return { error: err.message || "Failed to declare competition results." };
  }
}
