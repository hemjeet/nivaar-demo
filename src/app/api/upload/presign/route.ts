import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  ALLOWED_IMAGE_TYPES,
  createPresignedUpload,
  isCloudStorageConfigured,
} from "@/lib/storage";

const presignSchema = z.object({
  contentType: z.string().refine((v) => v in ALLOWED_IMAGE_TYPES, {
    message: "Only JPG, PNG, or WebP images are supported",
  }),
  purpose: z.enum(["photo", "bill"]).default("photo"),
});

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

  const rl = await checkRateLimit(`presign:${user.id}`, 25, 600);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Upload rate limit reached" }, { status: 429 });
  }

  if (!isCloudStorageConfigured()) {
    return NextResponse.json({ mode: "local" });
  }

  const body = await req.json();
  const parsed = presignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid file type" },
      { status: 400 }
    );
  }

  const result = await createPresignedUpload(parsed.data);
  return NextResponse.json({ mode: "presigned", ...result });
}
