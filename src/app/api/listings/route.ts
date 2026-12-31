import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { createListingSchema } from "@/lib/validators";
import { validateCategorySpecs } from "@/lib/categorySpecs";
import { suggestRealisticPrice } from "@/lib/pricing";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  MAX_ACTIVE_LISTINGS_PER_USER,
  MAX_POSTS_PER_24H,
  scanListingForSpamAndDealer,
} from "@/lib/moderation";
import { matchCategoryIdsForQuery } from "@/lib/constants";
import { publicUserSelect, serializeListing } from "@/lib/serializers";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const city = searchParams.get("city") || "";
  const category = searchParams.get("category") || "";
  const q = (searchParams.get("q") || "").trim();
  const bill = searchParams.get("bill") === "true";
  const warranty = searchParams.get("warranty") === "true";
  const verified = searchParams.get("verified") === "true";
  const aadhaarOnly = searchParams.get("aadhaar") === "true";
  const freshOnly = searchParams.get("fresh") === "true";
  const minPriceRaw = searchParams.get("minPrice");
  const maxPriceRaw = searchParams.get("maxPrice");
  const specKey = (searchParams.get("specKey") || "").trim();
  const specVal = (searchParams.get("specVal") || "").trim();
  const specKey2 = (searchParams.get("specKey2") || "").trim();
  const specVal2 = (searchParams.get("specVal2") || "").trim();
  const sort = searchParams.get("sort") || "newest";
  const mine = searchParams.get("mine") === "true";
  const savedOnly = searchParams.get("saved") === "true";

  const user = await getCurrentUser();
  const savedRows = user
    ? await prisma.savedListing.findMany({
        where: { userId: user.id },
        select: { listingId: true },
      })
    : [];
  const savedSet = new Set(savedRows.map((s) => s.listingId));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {};

  if (mine) {
    if (!user) return NextResponse.json({ listings: [] });
    where.sellerId = user.id;
  } else {
    // Marketplace feed shows ONLY approved, non-sold listings — zero spam/unreviewed ads
    where.status = { not: "SOLD" };
    where.approvalStatus = "APPROVED";
  }

  if (savedOnly) {
    if (!user) return NextResponse.json({ listings: [] });
    where.id = { in: Array.from(savedSet) };
    delete where.status;
    delete where.approvalStatus;
  }

  if (city && city !== "All NCR") where.city = city;
  if (category && category !== "all") where.category = category;
  if (bill) where.billAvailable = true;
  if (warranty) where.warrantyActive = true;
  if (verified) where.seller = { ...(where.seller || {}), idVerified: true };
  if (aadhaarOnly) where.seller = { ...(where.seller || {}), aadhaarVerified: true };
  if (freshOnly) {
    where.createdAt = { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) };
  }

  if (minPriceRaw || maxPriceRaw) {
    const priceFilter: { gte?: number; lte?: number } = {};
    const minPrice = minPriceRaw ? Number(minPriceRaw) : NaN;
    const maxPrice = maxPriceRaw ? Number(maxPriceRaw) : NaN;
    if (!Number.isNaN(minPrice) && minPrice >= 0) priceFilter.gte = minPrice;
    if (!Number.isNaN(maxPrice) && maxPrice > 0) priceFilter.lte = maxPrice;
    if (Object.keys(priceFilter).length > 0) where.priceInr = priceFilter;
  }

  if (q) {
    const matchedCategories = matchCategoryIdsForQuery(q);
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { brand: { contains: q, mode: "insensitive" } },
      { model: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { locality: { contains: q, mode: "insensitive" } },
      { meetupZone: { contains: q, mode: "insensitive" } },
      { city: { contains: q, mode: "insensitive" } },
      { storage: { contains: q, mode: "insensitive" } },
      ...(matchedCategories.length > 0
        ? [{ category: { in: matchedCategories } }]
        : []),
    ];
  }

  const orderBy =
    sort === "price-asc"
      ? [{ priceInr: "asc" as const }]
      : sort === "price-desc"
        ? [{ priceInr: "desc" as const }]
        : [{ bumpedAt: "desc" as const }, { createdAt: "desc" as const }];

  const rows = await prisma.listing.findMany({
    where,
    orderBy,
    include: {
      seller: { select: publicUserSelect },
      _count: { select: { savedBy: true, reports: true } },
    },
    take: 60,
  });

  const serialized = rows.map((r) => serializeListing(r, savedSet));
  const filtered = serialized.filter((item) => {
    if (specKey && specVal && item.categorySpecs[specKey] !== specVal) return false;
    if (specKey2 && specVal2 && item.categorySpecs[specKey2] !== specVal2) return false;
    return true;
  });

  return NextResponse.json({
    listings: filtered,
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to post a gadget", code: "AUTH_REQUIRED" },
      { status: 401 }
    );
  }

  const rl = await checkRateLimit(`post-listing:${user.id}`, 6, 3600);
  if (!rl.allowed && !user.isAdmin) {
    return NextResponse.json(
      { error: "Too many listing attempts this hour. Please wait before trying again." },
      { status: 429 }
    );
  }

  // Objective #2: Verified users only (Aadhaar verified required before posting)
  if (!user.aadhaarVerified) {
    return NextResponse.json(
      {
        error:
          "Aadhaar verification is required before posting to keep Nivaar spam-free and end-user only.",
        code: "AADHAAR_REQUIRED",
      },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = createListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Please complete all required fields" },
      { status: 400 }
    );
  }

  const d = parsed.data;

  // Objective #6: Strict mandatory category-specific fields BEFORE approval
  const specCheck = validateCategorySpecs(d.category, d.categorySpecs);
  if (!specCheck.ok) {
    return NextResponse.json(
      {
        error: `Missing mandatory ${d.category} specs: ${specCheck.missing.join(", ")}`,
        missingSpecs: specCheck.missing,
      },
      { status: 400 }
    );
  }

  // Objective #4: Anti-dealer cap — max 3 active listings per end-user
  const activeCount = await prisma.listing.count({
    where: {
      sellerId: user.id,
      status: { in: ["ACTIVE", "RESERVED"] },
      approvalStatus: { in: ["APPROVED", "PENDING_REVIEW"] },
    },
  });
  if (activeCount >= MAX_ACTIVE_LISTINGS_PER_USER && !user.isAdmin) {
    return NextResponse.json(
      {
        error: `End-user limit reached (${MAX_ACTIVE_LISTINGS_PER_USER} active listings max). Mark an existing gadget Sold before posting another — no dealers allowed.`,
        code: "DEALER_LIMIT",
      },
      { status: 403 }
    );
  }

  // Objective #1: Anti-spam velocity limit (max 3 posts per 24h)
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recentPosts = await prisma.listing.count({
    where: { sellerId: user.id, createdAt: { gte: dayAgo } },
  });
  if (recentPosts >= MAX_POSTS_PER_24H && !user.isAdmin) {
    return NextResponse.json(
      { error: "Daily posting limit reached (3/24h) to prevent spam." },
      { status: 429 }
    );
  }

  // Objective #1: Duplicate listing blocker
  const duplicate = await prisma.listing.findFirst({
    where: {
      sellerId: user.id,
      brand: d.brand,
      model: d.model,
      storage: d.storage,
      status: "ACTIVE",
      approvalStatus: { in: ["APPROVED", "PENDING_REVIEW"] },
    },
  });
  if (duplicate) {
    return NextResponse.json(
      {
        error:
          "Duplicate listing blocked: you already have an active post for this exact brand, model & storage.",
      },
      { status: 409 }
    );
  }

  // Objective #5: Realistic pricing calculation + verdict
  const pricing = suggestRealisticPrice({
    category: d.category,
    brand: d.brand,
    model: d.model,
    purchaseYear: d.purchaseYear,
    conditionGrade: d.conditionGrade,
    batteryHealth: d.batteryHealth ?? null,
    billAvailable: d.billAvailable,
    warrantyActive: d.warrantyActive,
    previousRepairs: d.previousRepairs,
    askingPrice: d.priceInr,
  });

  // Objective #1 & #4: Automated spam & dealer text scan
  const scan = scanListingForSpamAndDealer({
    title: d.title,
    description: d.description,
    defectsNote: d.defectsNote,
    priceVerdict: pricing.verdict,
  });

  if (scan.hardReject) {
    return NextResponse.json(
      {
        error: `Listing blocked by Nivaar anti-spam / anti-dealer shield: ${scan.summaryNote}`,
        flags: [...scan.dealerReasons, ...scan.spamFlags],
      },
      { status: 400 }
    );
  }

  const approvalStatus = scan.shouldHoldForReview ? "PENDING_REVIEW" : "APPROVED";

  const created = await prisma.listing.create({
    data: {
      sellerId: user.id,
      title: d.title,
      description: d.description,
      category: d.category,
      brand: d.brand,
      model: d.model,
      storage: d.storage,
      ram: d.ram || "",
      purchaseYear: d.purchaseYear,
      categorySpecs: JSON.stringify(d.categorySpecs),
      priceInr: d.priceInr,
      fairLowInr: pricing.low,
      fairHighInr: pricing.high,
      priceVerdict: pricing.verdict || "FAIR",
      negotiable: d.negotiable,
      conditionGrade: d.conditionGrade,
      batteryHealth: d.batteryHealth ?? null,
      billAvailable: d.billAvailable,
      billUrl: d.billUrl ?? null,
      boxAvailable: d.boxAvailable,
      warrantyActive: d.warrantyActive,
      warrantyNote: d.warrantyActive ? d.warrantyNote || "Under Warranty" : "Expired",
      // Mask seller-entered IMEI/serial immediately; never self-certify as independently checked
      imeiMasked: d.imeiMasked
        ? `••••${d.imeiMasked.replace(/\s|-/g, "").slice(-4)}`
        : "",
      imeiChecked: false,
      screenCondition: d.screenCondition,
      bodyCondition: d.bodyCondition,
      portsOk: d.portsOk,
      previousRepairs: d.previousRepairs,
      defectsNote: d.defectsNote || (d.previousRepairs ? "Repair disclosed" : "None disclosed"),
      endUserDeclared: true,
      city: d.city,
      locality: d.locality,
      meetupZone: d.meetupZone,
      photosJson: JSON.stringify(d.photos),
      status: "ACTIVE",
      approvalStatus,
      moderationNote: scan.summaryNote,
      dealerFlagScore: scan.dealerScore,
      spamFlagsJson: JSON.stringify(scan.spamFlags),
    },
    include: {
      seller: { select: publicUserSelect },
      _count: { select: { savedBy: true, reports: true } },
    },
  });

  return NextResponse.json(
    {
      listing: serializeListing(created),
      heldForReview: approvalStatus === "PENDING_REVIEW",
      reviewReason: scan.summaryNote,
    },
    { status: 201 }
  );
}
