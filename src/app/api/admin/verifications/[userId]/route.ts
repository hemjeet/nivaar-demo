import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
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
  if (!admin || !admin.isAdmin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = decisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid review decision" }, { status: 400 });
  }

  const approve = parsed.data.decision === "APPROVED";
  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      idReviewStatus: parsed.data.decision,
      idReviewNote: parsed.data.note || (approve ? `Approved by @${admin.username}` : "Please upload a clearer redacted ID photo."),
      idVerified: approve,
      aadhaarVerified: approve,
      phoneVerified: approve ? true : undefined,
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
