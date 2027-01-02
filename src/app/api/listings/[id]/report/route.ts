import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { reportListingSchema } from "@/lib/validators";
import { checkRateLimit } from "@/lib/rateLimit";
import { isStageVisible, loadFullMarketplaceConfig } from "@/lib/marketplaceConfig";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to report a listing" }, { status: 401 });
  }

  const rl = await checkRateLimit(`report:${user.id}`, 10, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many reports submitted. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const listing = await prisma.listing.findUnique({ where: { id } });
  if (!listing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  if (listing.sellerId === user.id) {
    return NextResponse.json({ error: "You cannot report your own listing" }, { status: 400 });
  }
  if (!user.isAdmin) {
    if (listing.approvalStatus !== "APPROVED") {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    const cfg = await loadFullMarketplaceConfig();
    const v = cfg.verticals.find((x) => x.id === listing.verticalId);
    const c = cfg.categories.find((x) => x.id === listing.category);
    if (
      !v ||
      !c ||
      !isStageVisible(v.id, v.isEnabled, v.rolloutStage, false) ||
      !isStageVisible(c.id, c.isEnabled, c.rolloutStage, false)
    ) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
  }

  const body = await req.json().catch(() => ({}));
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
