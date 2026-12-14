"use server";

import { db } from "@/lib/db";
import { generateJoinCode } from "@/lib/utils";
import { revalidatePath } from "next/cache";
import { AnnouncementCategory, HackathonStatus, RegistrationStatus, StudentType } from "@prisma/client";
import {
  requireAuthUser,
  requireHackathonOrganizer,
  requireTeamMember,
} from "@/lib/auth-guards";

export interface HackathonRegisterParams {
  slug: string;
  registrationType: "SOLO" | "CREATE_TEAM" | "JOIN_TEAM";
  teamName?: string;
  joinCode?: string;
  trackPreference?: string;
}

export async function registerForHackathon(params: HackathonRegisterParams) {
  const { error: authErr, user } = await requireAuthUser();
  if (authErr || !user) {
    return { error: "You must be signed in to register for a hackathon." };
  }

  const userId = user.id;

  try {
    const hackathon = await db.hackathon.findUnique({
      where: { slug: params.slug },
      include: {
        registrations: { where: { userId } },
      },
    });

    if (!hackathon) {
      return { error: "Hackathon not found." };
    }

    // Verify event is in REGISTRATION_OPEN stage
    if (hackathon.status !== HackathonStatus.REGISTRATION_OPEN) {
      return {
        error: `Registrations are not currently open for this event (current status: ${hackathon.status}).`,
      };
    }

    // Check audience restriction
    if (hackathon.audience === "INTERNAL_ONLY" && user.studentType === StudentType.EXTERNAL) {
      return {
        error:
          "This hackathon is an internal departmental competition reserved exclusively for students of Pravara Rural Engineering College (PREC), Loni.",
      };
    }

    // Guard duplicate registration (AT-04)
    if (hackathon.registrations.length > 0) {
      return { error: "You are already registered for this hackathon." };
    }

    // Solo verification (AT-07)
    if (params.registrationType === "SOLO") {
      if (!hackathon.allowSolo) {
        return {
          error: "Solo participation is not permitted for this competition. You must create or join a team.",
        };
      }

      // Generate a unique join code for the dedicated solo team
      let joinCode = "";
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = generateJoinCode();
        const existing = await db.team.findUnique({ where: { joinCode: candidate } });
        if (!existing) {
          joinCode = candidate;
          break;
        }
      }
      if (!joinCode) {
        return { error: "Failed to generate unique team identifier. Please retry." };
      }

      await db.$transaction(async (tx) => {
        const team = await tx.team.create({
          data: {
            name: `${user.name || "Solo"}'s Squad`,
            joinCode,
            hackathonId: hackathon.id,
            leaderId: userId,
            members: {
              create: {
                userId,
                role: "LEADER",
              },
            },
          },
        });

        await tx.registration.create({
          data: {
            hackathonId: hackathon.id,
            userId,
            teamId: team.id,
            status: RegistrationStatus.ACCEPTED,
            studentType: user.studentType || StudentType.INTERNAL,
            collegeName: user.collegeName || "Pravara Rural Engineering College, Loni",
          },
        });
      });

      revalidatePath(`/hackathons/${params.slug}`);
      revalidatePath("/dashboard");
      return { success: true };
    }

    if (params.registrationType === "CREATE_TEAM") {
      if (!params.teamName?.trim()) {
        return { error: "Team name is required." };
      }

      // Bounded retry generation for joinCode (max 5 attempts - Sec 10.2)
      let code: string | null = null;
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = generateJoinCode();
        const existing = await db.team.findUnique({ where: { joinCode: candidate } });
        if (!existing) {
          code = candidate;
          break;
        }
      }

      if (!code) {
        return { error: "Unable to generate a unique team join code. Please try again." };
      }

      // Atomic creation of Team, Leader membership, and Registration (Sec 10.9)
      const finalCode = code;
      await db.$transaction(async (tx) => {
        const team = await tx.team.create({
          data: {
            hackathonId: hackathon.id,
            name: params.teamName!.trim(),
            joinCode: finalCode,
            leaderId: userId,
            trackPreference: params.trackPreference,
            members: {
              create: {
                userId,
                role: "LEADER",
              },
            },
          },
        });

        await tx.registration.create({
          data: {
            hackathonId: hackathon.id,
            userId,
            teamId: team.id,
            status: RegistrationStatus.ACCEPTED,
            studentType: user.studentType || StudentType.INTERNAL,
            collegeName: user.collegeName || "Pravara Rural Engineering College, Loni",
          },
        });
      });

      revalidatePath(`/hackathons/${params.slug}`);
      revalidatePath("/dashboard");
      return { success: true };
    }

    if (params.registrationType === "JOIN_TEAM") {
      if (!params.joinCode?.trim()) {
        return { error: "Join code is required to join an existing team." };
      }

      const code = params.joinCode.trim().toUpperCase();

      // Transactional capacity check and join to prevent race conditions (AT-05 / Sec 10.3)
      await db.$transaction(async (tx) => {
        const existingTeam = await tx.team.findUnique({
          where: { joinCode: code },
          select: {
            id: true,
            hackathonId: true,
          },
        });

        if (!existingTeam || existingTeam.hackathonId !== hackathon.id) {
          throw new Error("Invalid join code for this hackathon.");
        }

        // Atomically count existing members within the transaction to eliminate READ COMMITTED capacity races
        const currentMemberCount = await tx.teamMember.count({
          where: { teamId: existingTeam.id },
        });

        if (currentMemberCount >= hackathon.maxTeamSize) {
          throw new Error(
            `This team has already reached the maximum capacity of ${hackathon.maxTeamSize} members.`
          );
        }

        await tx.teamMember.create({
          data: {
            teamId: existingTeam.id,
            userId,
            role: "MEMBER",
          },
        });

        await tx.registration.create({
          data: {
            hackathonId: hackathon.id,
            userId,
            teamId: existingTeam.id,
            status: RegistrationStatus.ACCEPTED,
            studentType: user.studentType || StudentType.INTERNAL,
            collegeName: user.collegeName || "Pravara Rural Engineering College, Loni",
          },
        });
      });

      revalidatePath(`/hackathons/${params.slug}`);
      revalidatePath("/dashboard");
      return { success: true };
    }

    return { error: "Invalid registration type." };
  } catch (err: any) {
    console.error("Hackathon registration error:", err);
    return { error: err.message || "Failed to complete registration." };
  }
}

export async function submitProject(data: {
  hackathonId: string;
  teamId: string;
  title: string;
  tagline: string;
  description: string;
  demoUrl?: string;
  repoUrl?: string;
  videoUrl?: string;
  deckUrl?: string;
  track?: string;
}) {
  // Authorization: Caller must be a verified member of the submitting team (AT-21)
  const { error: teamErr, user } = await requireTeamMember(data.teamId);
  if (teamErr || !user) {
    return { error: teamErr || "Unauthorized. You must be a member of this team." };
  }

  // Cross-hackathon guard: Team must be registered in the target hackathon
  const team = await db.team.findUnique({
    where: { id: data.teamId },
    select: { id: true, hackathonId: true },
  });
  if (!team || team.hackathonId !== data.hackathonId) {
    return { error: "This team is not registered for the target competition." };
  }

  // Active registration guard: ensure submitting user has an active registration (ACCEPTED or CHECKED_IN)
  const registration = await db.registration.findUnique({
    where: {
      hackathonId_userId: {
        hackathonId: data.hackathonId,
        userId: user.id,
      },
    },
    select: { status: true },
  });

  if (
    !registration ||
    (registration.status !== RegistrationStatus.ACCEPTED &&
      registration.status !== RegistrationStatus.CHECKED_IN)
  ) {
    return {
      error: "You must have an active registration (ACCEPTED or CHECKED_IN) to submit a project for this hackathon.",
    };
  }

  // Lifecycle check: Event must be in HACKING_LIVE stage (AT-12)
  const hackathon = await db.hackathon.findUnique({
    where: { id: data.hackathonId },
    select: { id: true, status: true, slug: true },
  });

  if (!hackathon) {
    return { error: "Hackathon not found." };
  }

  if (hackathon.status !== HackathonStatus.HACKING_LIVE) {
    return {
      error: `Submissions are locked. The hackathon is currently in the ${hackathon.status} stage.`,
    };
  }

  // Basic URL scheme validation
  const validateUrl = (url?: string) => {
    if (!url || !url.trim()) return undefined;
    const trimmed = url.trim();
    if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
      throw new Error(`URL "${trimmed}" must begin with http:// or https://`);
    }
    return trimmed;
  };

  try {
    const demoUrl = validateUrl(data.demoUrl);
    const repoUrl = validateUrl(data.repoUrl);
    const videoUrl = validateUrl(data.videoUrl);
    const deckUrl = validateUrl(data.deckUrl);

    await db.submission.upsert({
      where: { teamId: data.teamId },
      update: {
        title: data.title.trim(),
        tagline: data.tagline.trim(),
        description: data.description.trim(),
        demoUrl,
        repoUrl,
        videoUrl,
        deckUrl,
        track: data.track,
        updatedAt: new Date(),
      },
      create: {
        hackathonId: data.hackathonId,
        teamId: data.teamId,
        title: data.title.trim(),
        tagline: data.tagline.trim(),
        description: data.description.trim(),
        demoUrl,
        repoUrl,
        videoUrl,
        deckUrl,
        track: data.track,
      },
    });

    if (hackathon.slug) {
      revalidatePath(`/hackathons/${hackathon.slug}`);
      revalidatePath(`/hackathons/${hackathon.slug}/live`);
      revalidatePath(`/hackathons/${hackathon.slug}/submit`);
    }
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err: any) {
    console.error("Submit project error:", err);
    return { error: err.message || "Failed to submit project." };
  }
}

export async function postAnnouncement(
  hackathonId: string,
  title: string,
  content: string,
  category: AnnouncementCategory = AnnouncementCategory.GENERAL,
  isPinned = false
) {
  // Authorization: Caller must be an authorized organizer of this hackathon
  const { error: orgErr, hackathon } = await requireHackathonOrganizer(hackathonId);
  if (orgErr || !hackathon) {
    return { error: orgErr || "Unauthorized. Only event organizers can broadcast announcements." };
  }

  try {
    await db.announcement.create({
      data: {
        hackathonId,
        title: title.trim(),
        content: content.trim(),
        category,
        isPinned,
      },
    });

    if (hackathon.slug) {
      revalidatePath(`/hackathons/${hackathon.slug}`);
      revalidatePath(`/hackathons/${hackathon.slug}/live`);
    }
    revalidatePath(`/hackathons`);
    revalidatePath(`/organizer/hackathons/${hackathonId}`);
    return { success: true };
  } catch (err: any) {
    return { error: err.message || "Failed to post announcement." };
  }
}
