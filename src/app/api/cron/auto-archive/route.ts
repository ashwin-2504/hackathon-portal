import { NextResponse } from "next/server";
import { autoArchiveConcludedHackathons } from "@/lib/auto-archive";
import crypto from "crypto";

export const dynamic = "force-dynamic";

function isAuthorized(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    if (process.env.NODE_ENV === "production") {
      console.error("[CRON] CRON_SECRET is required in production but missing.");
      return false; // Strictly return 401 in production if missing
    }
    return true; // Allowed in local dev when secret is not configured
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader) {
    return false;
  }

  const expectedHeader = `Bearer ${cronSecret}`;

  // Use SHA-256 digest to prevent buffer length mismatch exceptions in timingSafeEqual and prevent timing attacks
  const authHash = crypto.createHash("sha256").update(authHeader).digest();
  const expectedHash = crypto.createHash("sha256").update(expectedHeader).digest();

  return crypto.timingSafeEqual(authHash, expectedHash);
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized cron trigger." }, { status: 401 });
  }

  const count = await autoArchiveConcludedHackathons();
  return NextResponse.json({
    success: true,
    archivedCount: count,
    timestamp: new Date().toISOString(),
  });
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized cron trigger." }, { status: 401 });
  }

  const count = await autoArchiveConcludedHackathons();
  return NextResponse.json({
    success: true,
    archivedCount: count,
    timestamp: new Date().toISOString(),
  });
}
