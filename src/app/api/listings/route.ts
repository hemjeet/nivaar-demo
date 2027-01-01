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
import {
  buildStandardizedTitle,
  normalizeCatalogKey,
  safeParseStringArray,
} from "@/lib/catalogUtils";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const city = searchParams.get("city") || "";
  const category = searchParams.get("category") || "";
  const q = (searchParams.get("q") || "").trim();
  const bill = searchParams.get("bill") === "true";
  const warranty = searchParams.get("warranty") === "true";
  const verified = searchParams.get("verified") === "true";
  const emailVerifiedOnly = searchParams.get("emailVerified") === "true";
  const aadhaarOnly = searchParams.get("aadhaar") === "true";
  const freshOnly = searchParams.get("fresh") === "true";
  const minPriceRaw = searchParams.get("minPrice");
  const maxPriceRaw = searchParams.get("maxPrice");
  const specKey = (searchParams.get("specKey") || "").trim();
  const specVal = (searchParams.get("specVal") || "").trim();
  const specKey2 = (searchParams.get("specKey2") || "").trim();
  const specVal2 = (searchParams.get("specVal2") || "").trim();
  const storageFilter = (searchParams.get("storage") || "").trim();
  const ramFilter = (searchParams.get("ram") || "").trim();
  const minBatteryRaw = searchParams.get("minBattery");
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
    // Marketplace feed shows ONLY approved, non-sold listings from email-verified sellers
    where.status = { not: "SOLD" };
    where.approvalStatus = "APPROVED";
    where.seller = { ...(where.seller || {}), emailVerified: true };
  }

  if (savedOnly) {
    if (!user) return NextResponse.json({ listings: [] });
    where.id = { in: Array.from(savedSet) };
    delete where.status;
    delete where.approvalStatus;
  }

  if (city && city !== "All India" && city !== "All NCR") {
    where.city = { equals: city, mode: "insensitive" };
  }
  if (category && category !== "all") where.category = category;
  if (bill) where.billAvailable = true;
  if (warranty) where.warrantyActive = true;
  if (verified) where.seller = { ...(where.seller || {}), idVerified: true };
  if (emailVerifiedOnly) where.seller = { ...(where.seller || {}), emailVerified: true };
  if (aadhaarOnly) where.seller = { ...(where.seller || {}), aadhaarVerified: true };
  if (freshOnly) {
    where.createdAt = { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) };
  }

  if (minPriceRaw || maxPriceRaw) {
    const priceFilter: { gte?: number; lte?: number } = {};
    const minPrice = minPriceRaw ? Number(minPriceRaw) : null;
    const maxPrice = maxPriceRaw ? Number(maxPriceRaw) : null;

    if (minPrice !== null && (Number.isNaN(minPrice) || minPrice < 0)) {
      return NextResponse.json(
        { error: "Minimum price must be ₹0 or higher." },
        { status: 400 }
      );
    }
    if (maxPrice !== null && (Number.isNaN(maxPrice) || maxPrice < 0)) {
      return NextResponse.json(
        { error: "Maximum price must be ₹0 or higher." },
        { status: 400 }
      );
    }
    if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
      return NextResponse.json(
        { error: "Minimum price cannot be greater than maximum price." },
        { status: 400 }
      );
    }
    if (minPrice !== null) priceFilter.gte = minPrice;
    if (maxPrice !== null && maxPrice > 0) priceFilter.lte = maxPrice;
    if (Object.keys(priceFilter).length > 0) where.priceInr = priceFilter;
  }

  if (storageFilter) {
    where.storage = { contains: storageFilter, mode: "insensitive" };
  }
  if (ramFilter) {
    where.ram = { contains: ramFilter, mode: "insensitive" };
  }
  if (minBatteryRaw) {
    const mb = Number(minBatteryRaw);
    if (!Number.isNaN(mb) && mb >= 50 && mb <= 100) {
      where.batteryHealth = { gte: mb };
    }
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
  let filtered = serialized.filter((item) => {
    if (specKey && specVal && item.categorySpecs[specKey] !== specVal) return false;
    if (specKey2 && specVal2 && item.categorySpecs[specKey2] !== specVal2) return false;
    return true;
  });

  // Prioritize title / brand / model matches over description-only matches when searching
  if (q && sort === "newest") {
    const needle = q.toLowerCase();
    const matchedCats = new Set(matchCategoryIdsForQuery(q));
    const scoreOf = (item: (typeof filtered)[number]) => {
      const title = item.title.toLowerCase();
      const brand = item.brand.toLowerCase();
      const model = item.model.toLowerCase();
      if (title === needle || model === needle) return 100;
      if (title.startsWith(needle) || brand === needle || model.startsWith(needle)) return 85;
      if (title.includes(needle)) return 70;
      if (brand.includes(needle) || model.includes(needle)) return 60;
      if (matchedCats.has(item.category)) return 40;
      if (
        item.city.toLowerCase().includes(needle) ||
        item.locality.toLowerCase().includes(needle) ||
        item.storage.toLowerCase().includes(needle)
      ) {
        return 25;
      }
      return 10; // description-only match
    };
    filtered = [...filtered].sort((a, b) => scoreOf(b) - scoreOf(a));
  }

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

  // MVP Gate: Email OTP verification required before posting (ID verification optional/planned)
  if (!user.emailVerified) {
    return NextResponse.json(
      {
        error:
          "Email verification is required before posting to keep Nivaar spam-free and end-user only.",
        code: "EMAIL_VERIFICATION_REQUIRED",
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

  // Server-side normalized catalog validation (preserves manual "Other / not listed" entries)
  let resolvedBrand = d.brand;
  let resolvedModel = d.model;
  let resolvedStorage = d.storage;
  let resolvedRam = d.ram || "";
  let resolvedColor = d.color || "";
  let resolvedBrandId: string | null = d.catalogBrandId || null;
  let resolvedModelId: string | null = d.catalogModelId || null;
  let resolvedVariantId: string | null = d.catalogVariantId || null;
  let isCustomEntry = Boolean(d.customEntry);
  let resolvedDeviceType = d.deviceType || "";
  let resolvedDeviceTypeId: string | null = d.catalogDeviceTypeId || null;

  if (resolvedDeviceTypeId) {
    const dtRow = await prisma.catalogDeviceType.findUnique({
      where: { id: resolvedDeviceTypeId },
      select: { id: true, categoryId: true, label: true },
    });
    if (!dtRow || dtRow.categoryId !== d.category) {
      return NextResponse.json(
        { error: "Selected device type does not match the chosen category." },
        { status: 400 }
      );
    }
    resolvedDeviceType = dtRow.label;
  }

  if (resolvedBrandId) {
    const brandRow = await prisma.catalogBrand.findUnique({
      where: { id: resolvedBrandId },
      select: { id: true, name: true, status: true },
    });
    if (!brandRow || brandRow.status !== "APPROVED") {
      return NextResponse.json(
        { error: "Selected brand is invalid or unavailable." },
        { status: 400 }
      );
    }
    resolvedBrand = brandRow.name;
  } else {
    isCustomEntry = true;
  }

  if (resolvedModelId) {
    const modelRow = await prisma.catalogModel.findUnique({
      where: { id: resolvedModelId },
      select: { id: true, brandId: true, deviceTypeId: true, name: true, status: true },
    });
    if (!modelRow || modelRow.status !== "APPROVED") {
      return NextResponse.json(
        { error: "Selected model is invalid or unavailable." },
        { status: 400 }
      );
    }
    if (resolvedBrandId && modelRow.brandId !== resolvedBrandId) {
      return NextResponse.json(
        { error: "Selected model does not belong to the selected brand." },
        { status: 400 }
      );
    }
    if (resolvedDeviceTypeId && modelRow.deviceTypeId !== resolvedDeviceTypeId) {
      return NextResponse.json(
        { error: "Selected model does not match the selected device type." },
        { status: 400 }
      );
    }
    resolvedModel = modelRow.name;
    resolvedBrandId = modelRow.brandId;
    resolvedDeviceTypeId = modelRow.deviceTypeId;
  } else {
    isCustomEntry = true;
  }

  if (resolvedVariantId) {
    const varRow = await prisma.catalogVariant.findUnique({
      where: { id: resolvedVariantId },
      select: { id: true, modelId: true, storage: true, ram: true, colorsJson: true },
    });
    if (!varRow || (resolvedModelId && varRow.modelId !== resolvedModelId)) {
      return NextResponse.json(
        { error: "Selected variant does not match the selected model." },
        { status: 400 }
      );
    }
    if (varRow.storage) resolvedStorage = varRow.storage;
    if (varRow.ram) resolvedRam = varRow.ram;
    const validColors = safeParseStringArray(varRow.colorsJson);
    if (
      resolvedColor &&
      validColors.length > 0 &&
      resolvedColor.toLowerCase() !== "other" &&
      !validColors.some((c) => c.toLowerCase() === resolvedColor.toLowerCase())
    ) {
      return NextResponse.json(
        { error: "Selected color is not valid for this model variant." },
        { status: 400 }
      );
    }
  }

  const standardizedTitle =
    buildStandardizedTitle({
      category: d.category,
      brand: resolvedBrand,
      model: resolvedModel,
      storage: resolvedStorage,
      ram: resolvedRam,
      color: resolvedColor,
    }) || d.title;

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
      brand: resolvedBrand,
      model: resolvedModel,
      storage: resolvedStorage,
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
    brand: resolvedBrand,
    model: resolvedModel,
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
    title: standardizedTitle,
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
      title: standardizedTitle,
      description: d.description,
      category: d.category,
      deviceType: resolvedDeviceType,
      brand: resolvedBrand,
      model: resolvedModel,
      storage: resolvedStorage,
      ram: resolvedRam,
      color: resolvedColor,
      catalogBrandId: resolvedBrandId,
      catalogModelId: resolvedModelId,
      catalogVariantId: resolvedVariantId,
      customEntry: isCustomEntry,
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

  // Queue user-submitted brand/model/variant entries for admin catalog review (prevents duplicates!)
  if (isCustomEntry && resolvedDeviceTypeId) {
    const kind =
      !resolvedBrandId && !resolvedModelId
        ? "BRAND_AND_MODEL"
        : !resolvedBrandId
          ? "BRAND"
          : !resolvedModelId
            ? "MODEL"
            : "VARIANT";
    const normBrand = normalizeCatalogKey(resolvedBrand);
    const normModel = normalizeCatalogKey(resolvedModel);

    const existingSub = await prisma.catalogSubmission.findFirst({
      where: {
        deviceTypeId: resolvedDeviceTypeId,
        normalizedBrandName: normBrand,
        normalizedModelName: normModel,
        ...(kind === "VARIANT"
          ? { storage: resolvedStorage, ram: resolvedRam }
          : {}),
        status: "PENDING",
      },
      select: { id: true },
    });
    if (!existingSub) {
      await prisma.catalogSubmission
        .create({
          data: {
            kind,
            categoryId: d.category,
            deviceTypeId: resolvedDeviceTypeId,
            brandId: resolvedBrandId,
            brandName: resolvedBrand,
            normalizedBrandName: normBrand,
            modelName: resolvedModel,
            normalizedModelName: normModel,
            storage: resolvedStorage,
            ram: resolvedRam,
            color: resolvedColor,
            listingId: created.id,
            submittedById: user.id,
            status: "PENDING",
          },
        })
        .catch(() => {});
    }
  }

  return NextResponse.json(
    {
      listing: serializeListing(created),
      heldForReview: approvalStatus === "PENDING_REVIEW",
      reviewReason: scan.summaryNote,
    },
    { status: 201 }
  );
}
