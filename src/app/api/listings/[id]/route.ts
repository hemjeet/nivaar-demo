import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { updateListingSchema } from "@/lib/validators";
import { BUMP_COOLDOWN_DAYS } from "@/lib/moderation";
import { publicUserSelect, serializeListing } from "@/lib/serializers";
import {
  isStageVisible,
  loadFullMarketplaceConfig,
  resolveSpecFieldsForCategory,
  stripSensitiveSpecs,
} from "@/lib/marketplaceConfig";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();

  const existing = await prisma.listing.findUnique({
    where: { id },
    include: {
      seller: { select: publicUserSelect },
      _count: { select: { savedBy: true, reports: true } },
    },
  });

  if (!existing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  const isAdmin = Boolean(user?.isAdmin);
  const isOwner = existing.sellerId === user?.id;

  // Non-owners/non-admins shouldn't browse rejected/pending listings publicly
  if (existing.approvalStatus !== "APPROVED" && !isOwner && !isAdmin) {
    return NextResponse.json(
      { error: "This listing is pending moderation review" },
      { status: 403 }
    );
  }

  // Enforce vertical & category feature flags / rollout stage
  const config = await loadFullMarketplaceConfig();
  const verticalCfg = config.verticals.find((v) => v.id === existing.verticalId);
  const categoryCfg = config.categories.find((c) => c.id === existing.category);
  const isVisible =
    Boolean(verticalCfg) &&
    Boolean(categoryCfg) &&
    isStageVisible(
      verticalCfg!.id,
      verticalCfg!.isEnabled,
      verticalCfg!.rolloutStage,
      isAdmin
    ) &&
    isStageVisible(
      categoryCfg!.id,
      categoryCfg!.isEnabled,
      categoryCfg!.rolloutStage,
      isAdmin
    );

  if (!isVisible && !isOwner && !isAdmin) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  await prisma.listing.update({
    where: { id },
    data: { viewsCount: { increment: 1 } },
  });

  const savedSet = new Set<string>();
  if (user) {
    const saved = await prisma.savedListing.findUnique({
      where: { userId_listingId: { userId: user.id, listingId: id } },
    });
    if (saved) savedSet.add(id);
  }

  const resolvedFields = resolveSpecFieldsForCategory(
    config.specFields,
    existing.verticalId,
    existing.category
  );
  const serialized = serializeListing(
    { ...existing, viewsCount: existing.viewsCount + 1 },
    savedSet
  );
  serialized.categorySpecs = stripSensitiveSpecs(
    resolvedFields,
    serialized.categorySpecs
  );

  return NextResponse.json({
    listing: serialized,
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const existing = await prisma.listing.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  if (existing.sellerId !== user.id && !user.isAdmin) {
    return NextResponse.json({ error: "You can only manage your own listings" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = updateListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data: any = {};
  if (parsed.data.status) data.status = parsed.data.status;
  if (parsed.data.priceInr) data.priceInr = parsed.data.priceInr;

  // Anti-spam fair bump: 7-day cooldown (no paid ad boosts!)
  if (parsed.data.bump) {
    const cooldownMs = BUMP_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
    const elapsed = Date.now() - new Date(existing.bumpedAt).getTime();
    if (elapsed < cooldownMs && !user.isAdmin) {
      const daysLeft = Math.ceil((cooldownMs - elapsed) / (24 * 60 * 60 * 1000));
      return NextResponse.json(
        {
          error: `Anti-spam cooldown: you can bump this listing again in ${daysLeft} day${daysLeft === 1 ? "" : "s"}.`,
        },
        { status: 429 }
      );
    }
    data.bumpedAt = new Date();
  }

  const updated = await prisma.listing.update({
    where: { id },
    data,
    include: {
      seller: { select: publicUserSelect },
      _count: { select: { savedBy: true, reports: true } },
    },
  });

  return NextResponse.json({ listing: serializeListing(updated) });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const existing = await prisma.listing.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  if (existing.sellerId !== user.id && !user.isAdmin) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }
  await prisma.listing.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
