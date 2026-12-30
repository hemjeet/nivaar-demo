import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { moderateListingSchema } from "@/lib/validators";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = moderateListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid moderation action" }, { status: 400 });
  }

  const updated = await prisma.listing.update({
    where: { id },
    data: {
      approvalStatus: parsed.data.approvalStatus,
      moderationNote: parsed.data.moderationNote || `Reviewed by @${user.username}`,
    },
  });

  // Resolve open reports once a moderator decides
  if (parsed.data.approvalStatus === "APPROVED") {
    await prisma.report.updateMany({
      where: { listingId: id, status: "OPEN" },
      data: { status: "DISMISSED" },
    });
  } else if (parsed.data.approvalStatus === "REJECTED") {
    await prisma.report.updateMany({
      where: { listingId: id, status: "OPEN" },
      data: { status: "RESOLVED" },
    });
  }

  return NextResponse.json({ ok: true, approvalStatus: updated.approvalStatus });
}
