import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { prisma } from "@/lib/db";

const decisionSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED"]),
  note: z.string().trim().max(300).optional().default(""),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  const { userId } = await context.params;
  const admin = await getCurrentUser();
  if (!admin) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (!admin.isAdmin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const rl = await checkRateLimit(`admin-verify:${admin.id}`, 60, 60);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Admin rate limit reached" }, { status: 429 });
  }

  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = decisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid review decision" }, { status: 400 });
  }

  const approve = parsed.data.decision === "APPROVED";
  // Note: manual ID review does NOT verify phone numbers — never mutate phoneVerified here.
  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      idReviewStatus: parsed.data.decision,
      idReviewNote:
        parsed.data.note ||
        (approve
          ? `Approved by @${admin.username}`
          : "Please upload a clearer redacted ID photo."),
      idVerified: approve,
      aadhaarVerified: approve,
      aadhaarVerifiedAt: approve ? new Date() : null,
    },
    select: {
      id: true,
      username: true,
      idReviewStatus: true,
      aadhaarVerified: true,
    },
  });

  return NextResponse.json({ ok: true, user: updated });
}
