import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { reportListingSchema } from "@/lib/validators";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to report a listing" }, { status: 401 });
  }

  const listing = await prisma.listing.findUnique({ where: { id } });
  if (!listing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  if (listing.sellerId === user.id) {
    return NextResponse.json({ error: "You cannot report your own listing" }, { status: 400 });
  }

  const body = await req.json();
  const parsed = reportListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Select a valid report reason" }, { status: 400 });
  }

  await prisma.report.upsert({
    where: { listingId_reporterId: { listingId: id, reporterId: user.id } },
    update: { reason: parsed.data.reason, details: parsed.data.details, status: "OPEN" },
    create: {
      listingId: id,
      reporterId: user.id,
      reason: parsed.data.reason,
      details: parsed.data.details,
    },
  });

  const openReports = await prisma.report.count({
    where: { listingId: id, status: "OPEN" },
  });

  // Auto-hold listing into moderation queue after 2 community reports
  if (openReports >= 2 && listing.approvalStatus === "APPROVED") {
    await prisma.listing.update({
      where: { id },
      data: {
        approvalStatus: "PENDING_REVIEW",
        moderationNote: `Auto-held after ${openReports} community reports (${parsed.data.reason})`,
      },
    });
  }

  return NextResponse.json({ ok: true, openReports });
}
