import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { updateListingSchema } from "@/lib/validators";
import { BUMP_COOLDOWN_DAYS } from "@/lib/moderation";
import { suggestRealisticPrice } from "@/lib/pricing";
import { safeParsePhotos } from "@/lib/constants";
import { deleteListingMediaFromCloud } from "@/lib/storage";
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

  if (existing.approvalStatus !== "APPROVED" && !isOwner && !isAdmin) {
    return NextResponse.json(
      { error: "This listing is pending moderation review" },
      { status: 403 }
    );
  }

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

  // Avoid inflating views when owner or admin checks their own listing
  const shouldBumpView = !isOwner && !isAdmin;
  if (shouldBumpView) {
    await prisma.listing.update({
      where: { id },
      data: { viewsCount: { increment: 1 } },
    });
  }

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
    {
      ...existing,
      viewsCount: shouldBumpView ? existing.viewsCount + 1 : existing.viewsCount,
    },
    savedSet,
    { includeModeration: isOwner || isAdmin }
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

  const body = await req.json().catch(() => ({}));
  const parsed = updateListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400 }
    );
  }

  const config = await loadFullMarketplaceConfig();
  const verticalCfg = config.verticals.find((v) => v.id === existing.verticalId);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data: any = {};

  if (parsed.data.status) {
    // Disallow sellers from reactivating moderation-rejected listings
    if (
      parsed.data.status === "ACTIVE" &&
      existing.approvalStatus === "REJECTED" &&
      !user.isAdmin
    ) {
      return NextResponse.json(
        { error: "Rejected listings cannot be reactivated without moderator review." },
        { status: 403 }
      );
    }
    data.status = parsed.data.status;
  }

  if (parsed.data.priceInr !== undefined) {
    const maxPrice = verticalCfg?.maxPriceInr ?? 2000000;
    if (parsed.data.priceInr > maxPrice) {
      return NextResponse.json(
        {
          error: `Price exceeds the limit for ${verticalCfg?.label || "this vertical"} (max ₹${maxPrice.toLocaleString("en-IN")}).`,
        },
        { status: 400 }
      );
    }
    data.priceInr = parsed.data.priceInr;
    if (verticalCfg?.supportsPriceEstimate) {
      const pricing = suggestRealisticPrice({
        category: existing.category,
        brand: existing.brand,
        model: existing.model,
        purchaseYear: existing.purchaseYear,
        conditionGrade: existing.conditionGrade,
        batteryHealth: existing.batteryHealth,
        billAvailable: existing.billAvailable,
        warrantyActive: existing.warrantyActive,
        previousRepairs: existing.previousRepairs,
        askingPrice: parsed.data.priceInr,
      });
      data.fairLowInr = pricing.low;
      data.fairHighInr = pricing.high;
      data.priceVerdict = pricing.verdict;
    }
  }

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

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No valid changes provided" }, { status: 400 });
  }

  const updated = await prisma.listing.update({
    where: { id },
    data,
    include: {
      seller: { select: publicUserSelect },
      _count: { select: { savedBy: true, reports: true } },
    },
  });

  return NextResponse.json({
    listing: serializeListing(updated, undefined, { includeModeration: true }),
  });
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
  // Best-effort S3 cleanup (awaited so serverless runtime finishes deletes before exit)
  await deleteListingMediaFromCloud({
    photos: safeParsePhotos(existing.photosJson),
    billUrl: existing.billUrl,
  });
  return NextResponse.json({ ok: true });
}
