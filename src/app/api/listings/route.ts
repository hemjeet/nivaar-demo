import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { createListingSchema } from "@/lib/validators";
import { suggestRealisticPrice } from "@/lib/pricing";
import { checkRateLimit } from "@/lib/rateLimit";
import { MAX_POSTS_PER_24H, scanListingForSpamAndDealer } from "@/lib/moderation";
import { matchCategoryIdsForQuery } from "@/lib/constants";
import { publicUserSelect, serializeListing } from "@/lib/serializers";
import {
  buildStandardizedTitle,
  normalizeCatalogKey,
  safeParseStringArray,
} from "@/lib/catalogUtils";
import {
  buildVerticalListingTitle,
  detectSensitiveAssetIdentifier,
  getMarketplaceConfigForViewer,
  isStageVisible,
  loadFullMarketplaceConfig,
  resolveSpecFieldsForCategory,
  stripSensitiveSpecs,
  validateDynamicCategorySpecs,
} from "@/lib/marketplaceConfig";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const city = searchParams.get("city") || "";
  const vertical = (searchParams.get("vertical") || "").trim();
  const category = (searchParams.get("category") || "").trim();
  const transactionType = (searchParams.get("transactionType") || "").trim().toUpperCase();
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
  const specMaxKey = (searchParams.get("specMaxKey") || "").trim();
  const specMaxValRaw = searchParams.get("specMaxVal");
  const specMinKey = (searchParams.get("specMinKey") || "").trim();
  const specMinValRaw = searchParams.get("specMinVal");
  const storageFilter = (searchParams.get("storage") || "").trim();
  const ramFilter = (searchParams.get("ram") || "").trim();
  const minBatteryRaw = searchParams.get("minBattery");
  const sort = searchParams.get("sort") || "newest";
  const mine = searchParams.get("mine") === "true";
  const savedOnly = searchParams.get("saved") === "true";

  // Validate price range fail-fast before any database calls.
  const minPriceTrim = (minPriceRaw ?? "").trim();
  const maxPriceTrim = (maxPriceRaw ?? "").trim();
  let priceFilter: { gte?: number; lte?: number } | null = null;
  if (minPriceTrim !== "" || maxPriceTrim !== "") {
    const parseNonNegInt = (s: string) => {
      if (!/^\d+$/.test(s)) return NaN;
      const n = Number(s);
      return Number.isSafeInteger(n) && n >= 0 ? n : NaN;
    };
    const minPrice = minPriceTrim !== "" ? parseNonNegInt(minPriceTrim) : null;
    const maxPrice = maxPriceTrim !== "" ? parseNonNegInt(maxPriceTrim) : null;

    if (minPrice !== null && Number.isNaN(minPrice)) {
      return NextResponse.json(
        { error: "Minimum price must be a non-negative whole number." },
        { status: 400 }
      );
    }
    if (maxPrice !== null && Number.isNaN(maxPrice)) {
      return NextResponse.json(
        { error: "Maximum price must be a non-negative whole number." },
        { status: 400 }
      );
    }
    if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
      return NextResponse.json(
        { error: "Minimum price cannot be greater than maximum price." },
        { status: 400 }
      );
    }
    priceFilter = {};
    if (minPrice !== null) priceFilter.gte = minPrice;
    // Zero is treated as a valid upper bound (e.g. maxPrice=0 matches only ₹0 listings)
    if (maxPrice !== null) priceFilter.lte = maxPrice;
  }

  const user = await getCurrentUser();
  const isAdmin = Boolean(user?.isAdmin);
  const viewerConfig = await getMarketplaceConfigForViewer(isAdmin);
  const visibleVerticalIds = viewerConfig.verticals.map((v) => v.id);
  const visibleCategoryIds = viewerConfig.categories.map((c) => c.id);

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
    // AND strictly inside feature-flag-visible verticals/categories for this viewer!
    where.status = { not: "SOLD" };
    where.approvalStatus = "APPROVED";
    where.seller = { ...(where.seller || {}), emailVerified: true };
    if (visibleVerticalIds.length === 0 || visibleCategoryIds.length === 0) {
      return NextResponse.json({ listings: [] });
    }
    where.verticalId = { in: visibleVerticalIds };
    where.category = { in: visibleCategoryIds };
  }

  if (savedOnly) {
    if (!user) return NextResponse.json({ listings: [] });
    where.id = { in: Array.from(savedSet) };
    // Keep moderation & feature-flag enforcement on saved listings for non-admins
    delete where.status;
    if (!isAdmin) {
      where.approvalStatus = "APPROVED";
      if (visibleVerticalIds.length === 0 || visibleCategoryIds.length === 0) {
        return NextResponse.json({ listings: [] });
      }
      where.verticalId = { in: visibleVerticalIds };
      where.category = { in: visibleCategoryIds };
    } else {
      delete where.approvalStatus;
      delete where.verticalId;
      delete where.category;
    }
  }

  if (city && city !== "All India" && city !== "All NCR") {
    where.city = { equals: city, mode: "insensitive" };
  }
  if (vertical && vertical !== "all") {
    if (!mine && !savedOnly && !visibleVerticalIds.includes(vertical)) {
      return NextResponse.json({ listings: [] });
    }
    where.verticalId = vertical;
  }
  if (category && category !== "all") {
    if (!mine && !savedOnly && !visibleCategoryIds.includes(category)) {
      return NextResponse.json({ listings: [] });
    }
    where.category = category;
  }
  if (["SALE", "RENT", "LEASE", "PG"].includes(transactionType)) {
    where.transactionType = transactionType;
  }
  if (bill) where.billAvailable = true;
  if (warranty) where.warrantyActive = true;
  if (verified) where.seller = { ...(where.seller || {}), idVerified: true };
  if (emailVerifiedOnly) where.seller = { ...(where.seller || {}), emailVerified: true };
  if (aadhaarOnly) where.seller = { ...(where.seller || {}), aadhaarVerified: true };
  if (freshOnly) {
    where.createdAt = { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) };
  }

  if (priceFilter && Object.keys(priceFilter).length > 0) {
    where.priceInr = priceFilter;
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

  // Allow-listed parameterized JSONB exact-match filtering (never interpolates raw SQL keys!)
  const allowedFilterKeys = new Set(
    viewerConfig.specFields.filter((sf) => sf.isFilterable).map((sf) => sf.fieldKey)
  );
  const jsonAndClauses: Prisma.ListingWhereInput[] = [];
  if (specKey && specVal && allowedFilterKeys.has(specKey)) {
    jsonAndClauses.push({ specsData: { path: [specKey], equals: specVal } });
  }
  if (specKey2 && specVal2 && allowedFilterKeys.has(specKey2)) {
    jsonAndClauses.push({ specsData: { path: [specKey2], equals: specVal2 } });
  }
  if (jsonAndClauses.length > 0) {
    where.AND = [...(where.AND || []), ...jsonAndClauses];
  }

  if (q) {
    const matchedCategories = matchCategoryIdsForQuery(q).filter((cid) =>
      visibleCategoryIds.includes(cid)
    );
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

  // Strip any sensitive spec fields before returning
  const specFieldsByCat = new Map<string, typeof viewerConfig.specFields>();
  const serialized = rows.map((r) => {
    const dto = serializeListing(r, savedSet, {
      includeModeration: mine || isAdmin,
    });
    const cacheKey = `${dto.verticalId || "electronics"}:${dto.category}`;
    let fields = specFieldsByCat.get(cacheKey);
    if (!fields) {
      fields = resolveSpecFieldsForCategory(
        viewerConfig.specFields,
        dto.verticalId || "electronics",
        dto.category
      );
      specFieldsByCat.set(cacheKey, fields);
    }
    dto.categorySpecs = stripSensitiveSpecs(fields, dto.categorySpecs);
    return dto;
  });

  // Safe numeric range filtering on allow-listed JSONB keys (e.g. kmDriven max, carpetAreaSqFt min)
  let filtered = serialized;
  if (specMaxKey && specMaxValRaw && allowedFilterKeys.has(specMaxKey)) {
    const maxNum = Number(specMaxValRaw);
    if (!Number.isNaN(maxNum) && maxNum >= 0) {
      filtered = filtered.filter((item) => {
        const val = Number(item.categorySpecs[specMaxKey]);
        return !Number.isNaN(val) && val <= maxNum;
      });
    }
  }
  if (specMinKey && specMinValRaw && allowedFilterKeys.has(specMinKey)) {
    const minNum = Number(specMinValRaw);
    if (!Number.isNaN(minNum) && minNum >= 0) {
      filtered = filtered.filter((item) => {
        const val = Number(item.categorySpecs[specMinKey]);
        return !Number.isNaN(val) && val >= minNum;
      });
    }
  }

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
      return 10;
    };
    filtered = [...filtered].sort((a, b) => scoreOf(b) - scoreOf(a));
  }

  return NextResponse.json({ listings: filtered });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to post a listing", code: "AUTH_REQUIRED" },
      { status: 401 }
    );
  }

  const rl = await checkRateLimit(`post-listing:${user.id}`, 8, 3600);
  if (!rl.allowed && !user.isAdmin) {
    return NextResponse.json(
      { error: "Too many listing attempts this hour. Please wait before trying again." },
      { status: 429 }
    );
  }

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

  const body = await req.json().catch(() => ({}));
  const parsed = createListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Please complete all required fields" },
      { status: 400 }
    );
  }

  const d = parsed.data;

  // 1. Authoritative DB-driven category, vertical & feature-flag enforcement
  const fullConfig = await loadFullMarketplaceConfig();
  const catRow = fullConfig.categories.find((c) => c.id === d.category);
  if (!catRow) {
    return NextResponse.json({ error: "Selected category is invalid." }, { status: 400 });
  }
  const verticalRow = fullConfig.verticals.find((v) => v.id === catRow.verticalId);
  if (!verticalRow) {
    return NextResponse.json({ error: "Selected marketplace vertical is invalid." }, { status: 400 });
  }

  // Prevent vertical/category mismatch spoofing
  if (d.verticalId && d.verticalId !== verticalRow.id) {
    return NextResponse.json(
      { error: "Category does not belong to the selected vertical." },
      { status: 400 }
    );
  }

  // Server-side feature-flag gate (UI hiding alone is never enough!)
  if (
    !isStageVisible(verticalRow.id, verticalRow.isEnabled, verticalRow.rolloutStage, user.isAdmin) ||
    !isStageVisible(catRow.id, catRow.isEnabled, catRow.rolloutStage, user.isAdmin)
  ) {
    return NextResponse.json(
      { error: "This category is not yet enabled for posting." },
      { status: 403 }
    );
  }

  // 2. Vertical-configured transactionType, photo count & price limits
  const allowedTx = verticalRow.transactionTypes.length
    ? verticalRow.transactionTypes
    : ["SALE"];
  if (!allowedTx.includes(d.transactionType)) {
    return NextResponse.json(
      {
        error: `${verticalRow.label} listings currently support: ${allowedTx.join(", ")}.`,
      },
      { status: 400 }
    );
  }

  if (d.photos.length < verticalRow.minPhotos) {
    return NextResponse.json(
      { error: `Please upload at least ${verticalRow.minPhotos} distinct photos.` },
      { status: 400 }
    );
  }
  if (d.photos.length > verticalRow.maxPhotos) {
    return NextResponse.json(
      { error: `Maximum ${verticalRow.maxPhotos} photos allowed for ${verticalRow.label}.` },
      { status: 400 }
    );
  }
  if (d.priceInr > verticalRow.maxPriceInr) {
    return NextResponse.json(
      {
        error: `Price exceeds the limit for ${verticalRow.label} (max ₹${verticalRow.maxPriceInr.toLocaleString("en-IN")}).`,
      },
      { status: 400 }
    );
  }

  // 3. Normalized catalog validation (when vertical/category uses Brand → Model → Variant)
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

  if (catRow.supportsCatalog) {
    if (resolvedDeviceTypeId) {
      const dtRow = await prisma.catalogDeviceType.findUnique({
        where: { id: resolvedDeviceTypeId },
        select: { id: true, categoryId: true, label: true },
      });
      if (!dtRow || dtRow.categoryId !== d.category) {
        return NextResponse.json(
          { error: "Selected type does not match the chosen category." },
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
    } else if (verticalRow.id === "electronics") {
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
          { error: "Selected model does not match the selected type." },
          { status: 400 }
        );
      }
      resolvedModel = modelRow.name;
      resolvedBrandId = modelRow.brandId;
      resolvedDeviceTypeId = modelRow.deviceTypeId;
    } else if (verticalRow.id === "electronics") {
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
          { error: "Selected color is not valid for this variant." },
          { status: 400 }
        );
      }
    }
  }

  // Electronics requires brand, model & storage just as before
  if (verticalRow.id === "electronics") {
    if (!resolvedBrand.trim() || !resolvedModel.trim() || !resolvedStorage.trim()) {
      return NextResponse.json(
        { error: "Brand, model, and storage/primary spec are required." },
        { status: 400 }
      );
    }
  }

  // 4. Reject sensitive identifiers (full plates, VIN/chassis, Aadhaar, PAN) in free-text fields
  for (const fieldVal of [d.title, d.description, d.defectsNote, d.locality]) {
    const piiErr = detectSensitiveAssetIdentifier(fieldVal);
    if (piiErr) {
      return NextResponse.json({ error: piiErr }, { status: 400 });
    }
  }

  // 5. Dynamic DB-driven specification validation (prevents unknown keys / option spoofing)
  const specFields = resolveSpecFieldsForCategory(
    fullConfig.specFields,
    verticalRow.id,
    catRow.id
  );
  const specCheck = validateDynamicCategorySpecs(specFields, d.categorySpecs);
  if (!specCheck.ok) {
    return NextResponse.json(
      {
        error: specCheck.error || `Missing mandatory fields: ${specCheck.missing.join(", ")}`,
        missingSpecs: specCheck.missing,
      },
      { status: 400 }
    );
  }

  const standardizedTitle =
    verticalRow.id === "electronics"
      ? buildStandardizedTitle({
          category: d.category,
          brand: resolvedBrand,
          model: resolvedModel,
          storage: resolvedStorage,
          ram: resolvedRam,
          color: resolvedColor,
        }) || d.title
      : buildVerticalListingTitle({
          verticalId: verticalRow.id,
          categoryLabel: catRow.label,
          brand: resolvedBrand,
          model: resolvedModel,
          storage: resolvedStorage,
          purchaseYear: d.purchaseYear,
          locality: d.locality,
          specs: specCheck.sanitized,
          fallbackTitle: d.title,
        });

  // 6. Configurable per-vertical active listing cap (DB-driven — no code change needed!)
  const activeCount = await prisma.listing.count({
    where: {
      sellerId: user.id,
      verticalId: verticalRow.id,
      status: { in: ["ACTIVE", "RESERVED"] },
      approvalStatus: { in: ["APPROVED", "PENDING_REVIEW"] },
    },
  });
  if (activeCount >= verticalRow.maxActiveListings && !user.isAdmin) {
    return NextResponse.json(
      {
        error: `Active listing limit reached for ${verticalRow.label} (${verticalRow.maxActiveListings} max). Mark an existing listing Sold before posting another.`,
        code: "DEALER_LIMIT",
      },
      { status: 403 }
    );
  }

  // 7. Anti-spam velocity limit (24h)
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recentPosts = await prisma.listing.count({
    where: { sellerId: user.id, createdAt: { gte: dayAgo } },
  });
  if (recentPosts >= MAX_POSTS_PER_24H && !user.isAdmin) {
    return NextResponse.json(
      { error: `Daily posting limit reached (${MAX_POSTS_PER_24H}/24h) to prevent spam.` },
      { status: 429 }
    );
  }

  // 8. Duplicate listing blocker (catalog verticals)
  if (resolvedBrand && resolvedModel && resolvedStorage) {
    const duplicate = await prisma.listing.findFirst({
      where: {
        sellerId: user.id,
        verticalId: verticalRow.id,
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
            "Duplicate listing blocked: you already have an active post for this exact item.",
        },
        { status: 409 }
      );
    }
  }

  // 9. Realistic pricing only when vertical supports it (no fabricated estimates for Properties/Vehicles/Furniture!)
  const pricing = verticalRow.supportsPriceEstimate
    ? suggestRealisticPrice({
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
      })
    : { low: 0, high: 0, verdict: "FAIR" as const };

  // 10. Vertical-specific spam, dealer/broker & fraud scan
  const scan = scanListingForSpamAndDealer({
    verticalId: verticalRow.id,
    title: standardizedTitle,
    description: d.description,
    defectsNote: d.defectsNote,
    priceVerdict: pricing.verdict,
  });

  if (scan.hardReject) {
    return NextResponse.json(
      {
        error: `Listing blocked by Nivaar anti-spam / policy shield: ${scan.summaryNote}`,
        flags: [...scan.dealerReasons, ...scan.spamFlags],
      },
      { status: 400 }
    );
  }

  const approvalStatus = scan.shouldHoldForReview ? "PENDING_REVIEW" : "APPROVED";

  const created = await prisma.listing.create({
    data: {
      sellerId: user.id,
      verticalId: verticalRow.id,
      transactionType: d.transactionType,
      ownerDeclaration: d.ownerDeclaration,
      title: standardizedTitle,
      description: d.description,
      category: catRow.id,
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
      // Dual-write legacy TEXT column and indexed JSONB specsData during rollout
      categorySpecs: JSON.stringify(specCheck.sanitized),
      specsData: specCheck.sanitized as Prisma.InputJsonValue,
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
      imeiMasked:
        verticalRow.id === "electronics" && d.imeiMasked
          ? `••••${d.imeiMasked.replace(/\s|-/g, "").slice(-4)}`
          : "",
      imeiChecked: false,
      screenCondition: d.screenCondition || "N/A",
      bodyCondition: d.bodyCondition || "N/A",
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

  // Queue user-submitted brand/model/variant entries for admin catalog review
  if (catRow.supportsCatalog && isCustomEntry && resolvedDeviceTypeId) {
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

    if (normBrand) {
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
              verticalId: verticalRow.id,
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
  }

  return NextResponse.json(
    {
      listing: serializeListing(created, undefined, { includeModeration: true }),
      heldForReview: approvalStatus === "PENDING_REVIEW",
      reviewReason: scan.summaryNote,
    },
    { status: 201 }
  );
}
