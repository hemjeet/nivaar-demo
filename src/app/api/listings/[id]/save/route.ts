import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { isStageVisible, loadFullMarketplaceConfig } from "@/lib/marketplaceConfig";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to save listings" }, { status: 401 });
  }

  const rl = await checkRateLimit(`save:${user.id}`, 60, 600);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many save actions. Please wait a moment." }, { status: 429 });
  }

  const listing = await prisma.listing.findUnique({
    where: { id },
    select: { id: true, sellerId: true, approvalStatus: true, verticalId: true, category: true },
  });
  if (!listing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  if (!user.isAdmin && listing.sellerId !== user.id) {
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

  const existing = await prisma.savedListing.findUnique({
    where: { userId_listingId: { userId: user.id, listingId: id } },
  });

  let saved = false;
  if (existing) {
    await prisma.savedListing.delete({
      where: { userId_listingId: { userId: user.id, listingId: id } },
    });
  } else {
    await prisma.savedListing.create({
      data: { userId: user.id, listingId: id },
    });
    saved = true;
  }

  const likesCount = await prisma.savedListing.count({ where: { listingId: id } });
  return NextResponse.json({ saved, likesCount });
}
