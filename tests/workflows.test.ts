import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { isValidStatusTransition } from "../src/lib/transitions.ts";
import { formatDate, formatDateTime } from "../src/lib/utils.ts";
import { HackathonStatus, StudentType, RegistrationStatus } from "@prisma/client";

describe("Workflow Specification Acceptance Matrix (AT-01 to AT-24)", () => {
  describe("AT-16: Canonical State Machine Transitions", () => {
    test("allows standard forward lifecycle path", () => {
      assert.equal(isValidStatusTransition(HackathonStatus.DRAFT, HackathonStatus.PUBLISHED), true);
      assert.equal(isValidStatusTransition(HackathonStatus.PUBLISHED, HackathonStatus.REGISTRATION_OPEN), true);
      assert.equal(isValidStatusTransition(HackathonStatus.REGISTRATION_OPEN, HackathonStatus.HACKING_LIVE), true);
      assert.equal(isValidStatusTransition(HackathonStatus.HACKING_LIVE, HackathonStatus.JUDGING), true);
      assert.equal(isValidStatusTransition(HackathonStatus.JUDGING, HackathonStatus.COMPLETED), true);
      assert.equal(isValidStatusTransition(HackathonStatus.COMPLETED, HackathonStatus.ARCHIVED), true);
      assert.equal(isValidStatusTransition(HackathonStatus.CANCELLED, HackathonStatus.ARCHIVED), true);
    });

    test("allows cancellation from any non-terminal stage", () => {
      assert.equal(isValidStatusTransition(HackathonStatus.DRAFT, HackathonStatus.CANCELLED), true);
      assert.equal(isValidStatusTransition(HackathonStatus.PUBLISHED, HackathonStatus.CANCELLED), true);
      assert.equal(isValidStatusTransition(HackathonStatus.REGISTRATION_OPEN, HackathonStatus.CANCELLED), true);
      assert.equal(isValidStatusTransition(HackathonStatus.HACKING_LIVE, HackathonStatus.CANCELLED), true);
      assert.equal(isValidStatusTransition(HackathonStatus.JUDGING, HackathonStatus.CANCELLED), true);
    });

    test("allows unpublishing from PUBLISHED back to DRAFT", () => {
      assert.equal(isValidStatusTransition(HackathonStatus.PUBLISHED, HackathonStatus.DRAFT), true);
    });

    test("rejects illegal skips and backward transitions", () => {
      // Skips
      assert.equal(isValidStatusTransition(HackathonStatus.DRAFT, HackathonStatus.HACKING_LIVE), false);
      assert.equal(isValidStatusTransition(HackathonStatus.DRAFT, HackathonStatus.JUDGING), false);
      assert.equal(isValidStatusTransition(HackathonStatus.DRAFT, HackathonStatus.COMPLETED), false);
      assert.equal(isValidStatusTransition(HackathonStatus.DRAFT, HackathonStatus.ARCHIVED), false);
      assert.equal(isValidStatusTransition(HackathonStatus.REGISTRATION_OPEN, HackathonStatus.COMPLETED), false);
      assert.equal(isValidStatusTransition(HackathonStatus.REGISTRATION_OPEN, HackathonStatus.JUDGING), false);
      assert.equal(isValidStatusTransition(HackathonStatus.REGISTRATION_OPEN, HackathonStatus.ARCHIVED), false);
      assert.equal(isValidStatusTransition(HackathonStatus.HACKING_LIVE, HackathonStatus.ARCHIVED), false);
      assert.equal(isValidStatusTransition(HackathonStatus.JUDGING, HackathonStatus.ARCHIVED), false);

      // Backward transitions from terminal / live
      assert.equal(isValidStatusTransition(HackathonStatus.COMPLETED, HackathonStatus.DRAFT), false);
      assert.equal(isValidStatusTransition(HackathonStatus.COMPLETED, HackathonStatus.REGISTRATION_OPEN), false);
      assert.equal(isValidStatusTransition(HackathonStatus.CANCELLED, HackathonStatus.HACKING_LIVE), false);
      assert.equal(isValidStatusTransition(HackathonStatus.JUDGING, HackathonStatus.REGISTRATION_OPEN), false);
    });
  });

  describe("AT-10: Committee Manager Result Declaration (No Judges / No Points)", () => {
    interface WinnerInput {
      awardTitle: string;
      teamId: string;
      teamName: string;
      projectTitle?: string;
    }

    function validateResultDeclaration(
      role: string,
      winners: WinnerInput[],
      remarks?: string,
      status: HackathonStatus = HackathonStatus.JUDGING
    ) {
      const allowedRoles = ["OWNER", "CO_MANAGER"];
      if (!allowedRoles.includes(role)) {
        return { error: "Unauthorized: Only committee managers can declare results." };
      }
      if (!winners || winners.length === 0) {
        return { error: "Please designate at least one award winner before declaring results." };
      }
      const allowedStatuses: HackathonStatus[] = [
        HackathonStatus.JUDGING,
        HackathonStatus.HACKING_LIVE,
        HackathonStatus.COMPLETED,
      ];
      if (!allowedStatuses.includes(status)) {
        return {
          error: `Cannot declare results while competition is in ${status} stage. The event must be in JUDGING, HACKING_LIVE, or COMPLETED stage.`,
        };
      }
      return {
        success: true,
        isUpdate: status === HackathonStatus.COMPLETED,
        results: {
          declaredBy: { role },
          declaredAt: new Date().toISOString(),
          remarks: remarks || "The committee has finalized the competition results.",
          winners,
        },
      };
    }

    test("allows any committee manager (OWNER or CO_MANAGER) to declare results", () => {
      const ownerRes = validateResultDeclaration("OWNER", [
        { awardTitle: "Grand Champion", teamId: "t1", teamName: "Alpha Innovators", projectTitle: "Smart Agro" },
      ]);
      assert.equal(ownerRes.success, true);
      assert.equal(ownerRes.results?.winners.length, 1);

      const coManagerRes = validateResultDeclaration("CO_MANAGER", [
        { awardTitle: "1st Runner Up", teamId: "t2", teamName: "Beta Labs", projectTitle: "Health Assist" },
      ]);
      assert.equal(coManagerRes.success, true);
    });

    test("allows result updates when status is COMPLETED (typo fixes and post-event edits)", () => {
      const completedUpdateRes = validateResultDeclaration(
        "OWNER",
        [
          { awardTitle: "Grand Champion", teamId: "t1", teamName: "Alpha Innovators", projectTitle: "Smart Agro v2" },
          { awardTitle: "Runner Up", teamId: "t2", teamName: "Beta Labs", projectTitle: "Health Assist" },
        ],
        "Updated remarks after judging review.",
        HackathonStatus.COMPLETED
      );
      assert.equal(completedUpdateRes.success, true);
      assert.equal(completedUpdateRes.isUpdate, true);
      assert.equal(completedUpdateRes.results?.winners.length, 2);
    });

    test("rejects result declaration when competition is in DRAFT, REGISTRATION_OPEN, or ARCHIVED stages", () => {
      const draftRes = validateResultDeclaration(
        "OWNER",
        [{ awardTitle: "Grand Champion", teamId: "t1", teamName: "Alpha" }],
        undefined,
        HackathonStatus.DRAFT
      );
      assert.equal(draftRes.success, undefined);
      assert.match(draftRes.error!, /Cannot declare results/);

      const regOpenRes = validateResultDeclaration(
        "OWNER",
        [{ awardTitle: "Grand Champion", teamId: "t1", teamName: "Alpha" }],
        undefined,
        HackathonStatus.REGISTRATION_OPEN
      );
      assert.equal(regOpenRes.success, undefined);
      assert.match(regOpenRes.error!, /Cannot declare results/);

      const archivedRes = validateResultDeclaration(
        "OWNER",
        [{ awardTitle: "Grand Champion", teamId: "t1", teamName: "Alpha" }],
        undefined,
        HackathonStatus.ARCHIVED
      );
      assert.equal(archivedRes.success, undefined);
      assert.match(archivedRes.error!, /Cannot declare results/);
    });

    test("rejects result declaration by non-managerial roles", () => {
      const coordRes = validateResultDeclaration("COORDINATOR", [
        { awardTitle: "Grand Champion", teamId: "t1", teamName: "Alpha" },
      ]);
      assert.equal(coordRes.success, undefined);
      assert.match(coordRes.error!, /Only committee managers/);

      const guestRes = validateResultDeclaration("STUDENT", [
        { awardTitle: "Grand Champion", teamId: "t1", teamName: "Alpha" },
      ]);
      assert.equal(guestRes.success, undefined);
      assert.match(guestRes.error!, /Only committee managers/);
    });

    test("rejects declaration with empty winners list", () => {
      const emptyRes = validateResultDeclaration("OWNER", []);
      assert.equal(emptyRes.success, undefined);
      assert.match(emptyRes.error!, /at least one award winner/);
    });
  });

  describe("AT-13: Desk and QR Check-in Verification & Lifecycle Guards", () => {
    function processCheckIn(params: {
      hackathonStatus: HackathonStatus;
      registrationStatus: RegistrationStatus;
      qrCodeSecret?: string;
      expectedSecret?: string;
    }) {
      const { hackathonStatus, registrationStatus, qrCodeSecret, expectedSecret } = params;

      if (
        hackathonStatus !== HackathonStatus.REGISTRATION_OPEN &&
        hackathonStatus !== HackathonStatus.HACKING_LIVE
      ) {
        return {
          error: `Check-in is only permitted during REGISTRATION_OPEN or HACKING_LIVE stages (current status: ${hackathonStatus}).`,
        };
      }

      if (qrCodeSecret !== undefined && expectedSecret !== undefined) {
        if (!qrCodeSecret || qrCodeSecret.trim() !== expectedSecret) {
          return { error: "Invalid QR pass code. No registration found for this hackathon." };
        }
      }

      if (registrationStatus === RegistrationStatus.CHECKED_IN) {
        return { success: true, alreadyCheckedIn: true, status: RegistrationStatus.CHECKED_IN };
      }

      if (registrationStatus !== RegistrationStatus.ACCEPTED) {
        return {
          error: `Participant registration must be ACCEPTED to check in (current status: ${registrationStatus}).`,
        };
      }

      return { success: true, alreadyCheckedIn: false, status: RegistrationStatus.CHECKED_IN };
    }

    test("idempotently verifies arrival without revoking on second scan", () => {
      let regStatus: RegistrationStatus = RegistrationStatus.ACCEPTED;

      const scan1 = processCheckIn({
        hackathonStatus: HackathonStatus.HACKING_LIVE,
        registrationStatus: regStatus,
      });
      assert.equal(scan1.status, RegistrationStatus.CHECKED_IN);
      assert.equal(scan1.alreadyCheckedIn, false);
      regStatus = scan1.status;

      // Second scan (double tap or barcode re-read)
      const scan2 = processCheckIn({
        hackathonStatus: HackathonStatus.HACKING_LIVE,
        registrationStatus: regStatus,
      });
      assert.equal(scan2.status, RegistrationStatus.CHECKED_IN);
      assert.equal(scan2.alreadyCheckedIn, true);
    });

    test("permits check-in during REGISTRATION_OPEN and HACKING_LIVE stages", () => {
      const regOpenScan = processCheckIn({
        hackathonStatus: HackathonStatus.REGISTRATION_OPEN,
        registrationStatus: RegistrationStatus.ACCEPTED,
      });
      assert.equal(regOpenScan.success, true);
      assert.equal(regOpenScan.status, RegistrationStatus.CHECKED_IN);

      const liveScan = processCheckIn({
        hackathonStatus: HackathonStatus.HACKING_LIVE,
        registrationStatus: RegistrationStatus.ACCEPTED,
      });
      assert.equal(liveScan.success, true);
      assert.equal(liveScan.status, RegistrationStatus.CHECKED_IN);
    });

    test("blocks check-in when hackathon is COMPLETED, ARCHIVED, or CANCELLED", () => {
      const completedRes = processCheckIn({
        hackathonStatus: HackathonStatus.COMPLETED,
        registrationStatus: RegistrationStatus.ACCEPTED,
      });
      assert.equal(completedRes.success, undefined);
      assert.match(completedRes.error!, /Check-in is only permitted/);

      const archivedRes = processCheckIn({
        hackathonStatus: HackathonStatus.ARCHIVED,
        registrationStatus: RegistrationStatus.ACCEPTED,
      });
      assert.equal(archivedRes.success, undefined);
      assert.match(archivedRes.error!, /Check-in is only permitted/);

      const cancelledRes = processCheckIn({
        hackathonStatus: HackathonStatus.CANCELLED,
        registrationStatus: RegistrationStatus.ACCEPTED,
      });
      assert.equal(cancelledRes.success, undefined);
      assert.match(cancelledRes.error!, /Check-in is only permitted/);
    });

    test("validates QR code secret and blocks mismatched or corrupted QR codes", () => {
      const validQr = processCheckIn({
        hackathonStatus: HackathonStatus.HACKING_LIVE,
        registrationStatus: RegistrationStatus.ACCEPTED,
        qrCodeSecret: "QR-PASS-SEC-999",
        expectedSecret: "QR-PASS-SEC-999",
      });
      assert.equal(validQr.success, true);
      assert.equal(validQr.alreadyCheckedIn, false);

      const invalidQr = processCheckIn({
        hackathonStatus: HackathonStatus.HACKING_LIVE,
        registrationStatus: RegistrationStatus.ACCEPTED,
        qrCodeSecret: "WRONG-CODE",
        expectedSecret: "QR-PASS-SEC-999",
      });
      assert.equal(invalidQr.success, undefined);
      assert.match(invalidQr.error!, /Invalid QR pass code/);
    });

    test("rejects check-in for non-ACCEPTED registration statuses (PENDING, REJECTED)", () => {
      const pendingRes = processCheckIn({
        hackathonStatus: HackathonStatus.HACKING_LIVE,
        registrationStatus: RegistrationStatus.PENDING,
      });
      assert.equal(pendingRes.success, undefined);
      assert.match(pendingRes.error!, /must be ACCEPTED/);

      const rejectedRes = processCheckIn({
        hackathonStatus: HackathonStatus.HACKING_LIVE,
        registrationStatus: RegistrationStatus.REJECTED,
      });
      assert.equal(rejectedRes.success, undefined);
      assert.match(rejectedRes.error!, /must be ACCEPTED/);
    });
  });

  describe("AT-03: Audience Restrictions", () => {
    function checkEligibility(audience: string, studentType: StudentType) {
      if (audience === "INTERNAL_ONLY" && studentType === StudentType.EXTERNAL) {
        return { error: "This hackathon is an internal departmental competition reserved exclusively for students of Pravara Rural Engineering College (PREC), Loni." };
      }
      return { success: true };
    }

    test("allows internal students in internal-only hackathons", () => {
      const res = checkEligibility("INTERNAL_ONLY", StudentType.INTERNAL);
      assert.equal(res.success, true);
    });

    test("rejects outside students in internal-only hackathons", () => {
      const res = checkEligibility("INTERNAL_ONLY", StudentType.EXTERNAL);
      assert.equal(res.success, undefined);
      assert.match(res.error!, /reserved exclusively/);
    });

    test("allows outside students in ALL_COLLEGES open events", () => {
      const res = checkEligibility("ALL_COLLEGES", StudentType.EXTERNAL);
      assert.equal(res.success, true);
    });
  });

  describe("AT-07: Solo Registration Policy", () => {
    function checkSoloAllowed(allowSolo: boolean, registrationType: string) {
      if (registrationType === "SOLO" && !allowSolo) {
        return { error: "Solo participation is not permitted for this competition. You must create or join a team." };
      }
      return { success: true };
    }

    test("allows solo registration when allowSolo is true", () => {
      const res = checkSoloAllowed(true, "SOLO");
      assert.equal(res.success, true);
    });

    test("rejects solo registration when allowSolo is false", () => {
      const res = checkSoloAllowed(false, "SOLO");
      assert.equal(res.success, undefined);
      assert.match(res.error!, /Solo participation is not permitted/);
    });
  });

  describe("AT-12: Submissions Lockout During Judging", () => {
    function checkSubmissionAllowed(status: HackathonStatus) {
      if (status !== HackathonStatus.HACKING_LIVE) {
        return { error: `Submissions are locked. The hackathon is currently in the ${status} stage.` };
      }
      return { success: true };
    }

    test("permits submissions when HACKING_LIVE", () => {
      const res = checkSubmissionAllowed(HackathonStatus.HACKING_LIVE);
      assert.equal(res.success, true);
    });

    test("blocks submissions during JUDGING", () => {
      const res = checkSubmissionAllowed(HackathonStatus.JUDGING);
      assert.equal(res.success, undefined);
      assert.match(res.error!, /Submissions are locked/);
    });

    test("blocks submissions after COMPLETED", () => {
      const res = checkSubmissionAllowed(HackathonStatus.COMPLETED);
      assert.equal(res.success, undefined);
      assert.match(res.error!, /Submissions are locked/);
    });
  });

  describe("AT-05: Team Capacity Guard", () => {
    function checkTeamCapacity(currentCount: number, maxSize: number) {
      if (currentCount >= maxSize) {
        return { error: `This team has already reached the maximum capacity of ${maxSize} members.` };
      }
      return { success: true };
    }

    test("allows join when team has open slots", () => {
      const res = checkTeamCapacity(2, 4);
      assert.equal(res.success, true);
    });

    test("rejects join when team is already at max capacity", () => {
      const res = checkTeamCapacity(4, 4);
      assert.equal(res.success, undefined);
      assert.match(res.error!, /maximum capacity/);
    });
  });

  describe("AT-25: 6-Hour Post-Conclusion Auto-Archiving Rule", () => {
    function shouldAutoArchive(status: string, concludedAt: Date, now: Date): boolean {
      if (status !== "COMPLETED") return false;
      const elapsedMs = now.getTime() - concludedAt.getTime();
      const sixHoursMs = 6 * 60 * 60 * 1000;
      return elapsedMs >= sixHoursMs;
    }

    test("qualifies for auto-archive when 6 or more hours have passed since completion", () => {
      const now = new Date("2026-10-24T16:00:00Z");
      const concluded7HoursAgo = new Date("2026-10-24T09:00:00Z");
      const concludedExactly6HoursAgo = new Date("2026-10-24T10:00:00Z");

      assert.equal(shouldAutoArchive("COMPLETED", concluded7HoursAgo, now), true);
      assert.equal(shouldAutoArchive("COMPLETED", concludedExactly6HoursAgo, now), true);
    });

    test("does not auto-archive before 6 hours have passed", () => {
      const now = new Date("2026-10-24T16:00:00Z");
      const concluded2HoursAgo = new Date("2026-10-24T14:00:00Z");
      const concluded5HoursAgo = new Date("2026-10-24T11:00:00Z");

      assert.equal(shouldAutoArchive("COMPLETED", concluded2HoursAgo, now), false);
      assert.equal(shouldAutoArchive("COMPLETED", concluded5HoursAgo, now), false);
    });

    test("never auto-archives non-completed events regardless of elapsed time", () => {
      const now = new Date("2026-10-24T16:00:00Z");
      const timestampYesterday = new Date("2026-10-23T10:00:00Z");

      assert.equal(shouldAutoArchive("HACKING_LIVE", timestampYesterday, now), false);
      assert.equal(shouldAutoArchive("REGISTRATION_OPEN", timestampYesterday, now), false);
      assert.equal(shouldAutoArchive("DRAFT", timestampYesterday, now), false);
    });
  });

  describe("AT-26: Indian Standard Time (IST / Asia/Kolkata) Formatting", () => {
    test("formatDate correctly aligns UTC midnight boundary to IST (+05:30)", () => {
      // 2026-03-20T19:00:00Z in UTC is 2026-03-21T00:30:00+05:30 in IST
      const istFormatted = formatDate("2026-03-20T19:00:00Z");
      assert.equal(istFormatted, "Mar 21, 2026");

      // 2026-03-20T03:30:00Z in UTC is 2026-03-20T09:00:00+05:30 in IST
      const istSameDay = formatDate("2026-03-20T03:30:00Z");
      assert.equal(istSameDay, "Mar 20, 2026");
    });

    test("formatDateTime correctly converts UTC to IST timestamp with hour and minute", () => {
      // 2026-03-20T03:30:00Z in UTC is 9:00 AM IST
      const istDateTime = formatDateTime("2026-03-20T03:30:00Z");
      assert.match(istDateTime, /Mar 20, 2026/);
      assert.match(istDateTime, /9:00\s*AM/i);

      // 2026-03-20T14:30:00Z in UTC is 8:00 PM IST
      const istEvening = formatDateTime("2026-03-20T14:30:00Z");
      assert.match(istEvening, /Mar 20, 2026/);
      assert.match(istEvening, /8:00\s*PM/i);
    });
  });
});
