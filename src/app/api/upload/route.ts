import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import crypto from "crypto";

const ALLOWED_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp", "pdf"]);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized. Please sign in to upload assets." }, { status: 401 });
  }

  // Enforce MAX_FILE_SIZE_BYTES from Content-Length header early
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const contentLength = parseInt(contentLengthHeader, 10);
    if (!isNaN(contentLength) && contentLength > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "File size exceeds the 5MB maximum limit." },
        { status: 413 }
      );
    }
  }

  const { searchParams } = new URL(request.url);
  const rawFilename = searchParams.get("filename") || "upload.png";

  // Sanitize filename and prevent path traversal
  const cleanBase = rawFilename.replace(/^.*[\\\/]/, "");
  const extension = cleanBase.split(".").pop()?.toLowerCase() || "";

  if (!ALLOWED_EXTENSIONS.has(extension)) {
    return NextResponse.json(
      { error: `File type .${extension} is not permitted. Allowed: ${Array.from(ALLOWED_EXTENSIONS).join(", ")}` },
      { status: 400 }
    );
  }

  // Safe unique filename
  const safeFilename = `uploads/${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${extension}`;

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "Blob storage is not configured for production uploads." },
        { status: 500 }
      );
    }
    // Return explicit local dev fallback
    return NextResponse.json({
      url: `https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80`,
      mock: true,
      message: "Development fallback: BLOB_READ_WRITE_TOKEN unset.",
    });
  }

  try {
    if (!request.body) {
      return NextResponse.json({ error: "Missing file body." }, { status: 400 });
    }

    // Stream with byte limit enforcement to protect against chunked or spoofed uploads
    let totalBytes = 0;
    const byteLimiterStream = new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        totalBytes += chunk.byteLength;
        if (totalBytes > MAX_FILE_SIZE_BYTES) {
          controller.error(new Error("File size exceeds the 5MB maximum limit."));
          return;
        }
        controller.enqueue(chunk);
      },
    });

    const limitedBody = request.body.pipeThrough(byteLimiterStream);

    const blob = await put(safeFilename, limitedBody, {
      access: "public",
    });

    return NextResponse.json(blob);
  } catch (err: any) {
    if (err.message?.includes("5MB maximum limit")) {
      return NextResponse.json({ error: err.message }, { status: 413 });
    }
    return NextResponse.json({ error: err.message || "Upload failed." }, { status: 500 });
  }
}
