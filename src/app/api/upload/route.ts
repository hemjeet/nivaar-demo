import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import path from "path";
import { mkdir, writeFile } from "fs/promises";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  ALLOWED_IMAGE_TYPES,
  isCloudStorageConfigured,
  putBufferToCloud,
} from "@/lib/storage";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to upload photos" }, { status: 401 });
  }
  if (!user.emailVerified) {
    return NextResponse.json(
      {
        error: "Verify your email address before uploading listing photos or documents.",
        code: "EMAIL_VERIFICATION_REQUIRED",
      },
      { status: 403 }
    );
  }

  const rl = await checkRateLimit(`upload:${user.id}`, 20, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Upload rate limit reached. Wait a moment before uploading again." },
      { status: 429 }
    );
  }

  const formData = await req.formData();
  const file = formData.get("file");
  const purpose = formData.get("purpose") === "bill" ? "bill" : "photo";

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No image file provided" }, { status: 400 });
  }

  const ext = ALLOWED_IMAGE_TYPES[file.type];
  if (!ext) {
    return NextResponse.json(
      { error: "Only JPG, PNG, or WebP images are supported" },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Image must be under 5 MB" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  // Verify actual image file signature (magic bytes) to prevent spoofed MIME uploads
  const isJpeg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isWebp =
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP";
  if (!isJpeg && !isPng && !isWebp) {
    return NextResponse.json(
      { error: "Uploaded file content is not a valid JPG, PNG, or WebP image" },
      { status: 400 }
    );
  }

  // Automatically store in AWS S3 / Cloudflare R2 in production
  if (isCloudStorageConfigured()) {
    try {
      const url = await putBufferToCloud({
        buffer,
        contentType: file.type,
        purpose,
      });
      return NextResponse.json({ url, storage: "cloud" }, { status: 201 });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Cloud storage upload failed";
      console.error("S3 upload error:", err);
      return NextResponse.json(
        { error: `S3 upload failed: ${message}` },
        { status: 502 }
      );
    }
  }

  // Automatic local disk fallback for zero-config local development
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadDir, { recursive: true });
  const fileName = `${randomUUID()}.${ext}`;
  await writeFile(path.join(uploadDir, fileName), buffer);

  return NextResponse.json({ url: `/uploads/${fileName}`, storage: "local" }, { status: 201 });
}
