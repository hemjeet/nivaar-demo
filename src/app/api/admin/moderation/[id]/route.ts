import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { moderateListingSchema } from "@/lib/validators";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (!user.isAdmin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const rl = await checkRateLimit(`admin-mod:${user.id}`, 60, 60);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Admin rate limit reached" }, { status: 429 });
  }

  const existing = await prisma.listing.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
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
