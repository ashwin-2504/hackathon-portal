import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { CommitteeRole, HackathonStatus, User, UserRole } from "@prisma/client";

/**
 * Standard authorized session user lookup.
 */
export async function getSessionUser(): Promise<User | null> {
  const session = await auth();
  if (!session?.user) return null;

  const id = session.user.id;
  const email = session.user.email ? String(session.user.email).toLowerCase().trim() : null;

  if (id) {
    const userById = await db.user.findUnique({ where: { id } });
    if (userById) return userById;
  }

  if (email) {
    const userByEmail = await db.user.findUnique({ where: { email } });
    if (userByEmail) return userByEmail;
  }

  return null;
}

/**
 * Require an authenticated user, returning null or an error object if unauthenticated.
 */
export async function requireAuthUser() {
  const user = await getSessionUser();
  if (!user) {
    return { error: "Authentication required. Please sign in." as const, user: null };
  }
  return { error: null, user };
}

/**
 * Verify whether a user is an authorized member of a committee with the specified roles.
 */
export async function requireCommitteeRole(
  committeeId: string,
  allowedRoles: CommitteeRole[] = [CommitteeRole.OWNER, CommitteeRole.CO_MANAGER, CommitteeRole.COORDINATOR]
) {
  const { error, user } = await requireAuthUser();
  if (error || !user) {
    return { error: error || "Unauthorized", user: null, membership: null };
  }

  if (user.role === UserRole.ADMIN) {
    return { error: null, user, membership: null, isAdmin: true };
  }

  const membership = await db.committeeMember.findUnique({
    where: {
      committeeId_userId: {
        committeeId,
        userId: user.id,
      },
    },
  });

  if (!membership || !allowedRoles.includes(membership.role)) {
    return {
      error: "You do not have sufficient committee permissions to perform this action.",
      user,
      membership: null,
    };
  }

  return { error: null, user, membership };
}

/**
 * Verify whether a user is an authorized organizer for a given hackathon.
 */
export async function requireHackathonOrganizer(
  hackathonId: string,
  allowedRoles: CommitteeRole[] = [CommitteeRole.OWNER, CommitteeRole.CO_MANAGER, CommitteeRole.COORDINATOR]
) {
  const hackathon = await db.hackathon.findUnique({
    where: { id: hackathonId },
    select: { id: true, committeeId: true, status: true, slug: true, minTeamSize: true, maxTeamSize: true, allowSolo: true },
  });

  if (!hackathon) {
    return { error: "Hackathon not found.", user: null, hackathon: null };
  }

  const { error, user, membership, isAdmin } = await requireCommitteeRole(
    hackathon.committeeId,
    allowedRoles
  );

  if (error || !user) {
    return { error: error || "You are not authorized to manage this hackathon.", user: null, hackathon: null };
  }

  return { error: null, user, hackathon, membership, isAdmin: Boolean(isAdmin) };
}

/**
 * Verify whether a user is an active member of a team.
 */
export async function requireTeamMember(teamId: string) {
  const { error, user } = await requireAuthUser();
  if (error || !user) {
    return { error: error || "Unauthorized", user: null, teamMember: null };
  }

  const member = await db.teamMember.findUnique({
    where: {
      teamId_userId: {
        teamId,
        userId: user.id,
      },
    },
  });

  if (!member) {
    return {
      error: "You are not a member of this team.",
      user,
      teamMember: null,
    };
  }

  return { error: null, user, teamMember: member };
}

/**
 * Canonical state machine transition map.
 */
export { isValidStatusTransition } from "./transitions";
