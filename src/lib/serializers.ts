import { safeParsePhotos } from "./constants";
import { safeParseCategorySpecs } from "./categorySpecs";
import type { ListingDTO, MessageDTO } from "./types";

// Never expose isAdmin, email, phone, or passwordHash on public seller DTOs.
export const publicUserSelect = {
  id: true,
  name: true,
  username: true,
  city: true,
  avatarInitials: true,
  phoneVerified: true,
  emailVerified: true,
  idVerified: true,
  aadhaarVerified: true,
  accountType: true,
  responseRate: true,
  dealsCount: true,
  rating: true,
  reviewsCount: true,
  createdAt: true,
} as const;

export interface SerializeListingOptions {
  /** Only true for admins and the listing's own seller (hides internal scoring/flags from public). */
  includeModeration?: boolean;
}

export function serializeListing(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  row: any,
  savedSet?: Set<string>,
  opts?: SerializeListingOptions
): ListingDTO {
  const includeModeration = Boolean(opts?.includeModeration);
  let spamFlags: string[] = [];
  if (includeModeration) {
    try {
      const parsed = JSON.parse(row.spamFlagsJson || "[]");
      if (Array.isArray(parsed)) spamFlags = parsed.map(String);
    } catch {
      spamFlags = [];
    }
  }

  const parsedSpecs =
    row.specsData &&
    typeof row.specsData === "object" &&
    !Array.isArray(row.specsData) &&
    Object.keys(row.specsData).length > 0
      ? Object.fromEntries(
          Object.entries(row.specsData)
            .filter(
              ([k, v]) =>
                !["__proto__", "constructor", "prototype"].includes(k) &&
                v !== null &&
                v !== undefined &&
                String(v).trim() !== ""
            )
            .map(([k, v]) => [k, String(v).trim()])
        )
      : safeParseCategorySpecs(row.categorySpecs || "{}");

  return {
    id: row.id,
    sellerId: row.sellerId,
    seller: {
      ...row.seller,
      createdAt: new Date(row.seller.createdAt).toISOString(),
    },
    verticalId: row.verticalId || "electronics",
    transactionType: row.transactionType || "SALE",
    ownerDeclaration: row.ownerDeclaration || "INDIVIDUAL_OWNER",
    title: row.title,
    description: row.description,
    category: row.category,
    deviceType: row.deviceType || "",
    brand: row.brand,
    model: row.model,
    storage: row.storage,
    ram: row.ram,
    color: row.color || "",
    catalogBrandId: row.catalogBrandId ?? null,
    catalogModelId: row.catalogModelId ?? null,
    catalogVariantId: row.catalogVariantId ?? null,
    customEntry: Boolean(row.customEntry),
    purchaseYear: row.purchaseYear,
    categorySpecs: parsedSpecs,
    priceInr: row.priceInr,
    fairLowInr: row.fairLowInr,
    fairHighInr: row.fairHighInr,
    priceVerdict: row.priceVerdict || "FAIR",
    negotiable: row.negotiable,
    conditionGrade: row.conditionGrade,
    batteryHealth: row.batteryHealth,
    billAvailable: row.billAvailable,
    // Never expose invoice URLs or private storage keys on listing DTOs
    billUrl: null,
    boxAvailable: row.boxAvailable,
    warrantyActive: row.warrantyActive,
    warrantyNote: row.warrantyNote,
    imeiMasked: row.imeiMasked
      ? `••••${String(row.imeiMasked).replace(/\s|-/g, "").slice(-4)}`
      : "",
    imeiChecked: Boolean(row.imeiChecked),
    screenCondition: row.screenCondition,
    bodyCondition: row.bodyCondition,
    portsOk: row.portsOk,
    previousRepairs: row.previousRepairs,
    defectsNote: row.defectsNote,
    endUserDeclared: row.endUserDeclared ?? true,
    city: row.city,
    locality: row.locality,
    meetupZone: row.meetupZone,
    photos: safeParsePhotos(row.photosJson),
    status: row.status,
    approvalStatus: row.approvalStatus || "APPROVED",
    moderationNote: includeModeration ? row.moderationNote || "" : "",
    dealerFlagScore: includeModeration ? row.dealerFlagScore || 0 : 0,
    spamFlags,
    viewsCount: row.viewsCount,
    likesCount: row._count?.savedBy ?? 0,
    reportsCount: includeModeration ? row._count?.reports ?? 0 : 0,
    isSaved: savedSet ? savedSet.has(row.id) : false,
    bumpedAt: new Date(row.bumpedAt).toISOString(),
    createdAt: new Date(row.createdAt).toISOString(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serializeMessage(m: any): MessageDTO {
  return {
    id: m.id,
    threadId: m.threadId,
    senderId: m.senderId,
    sender: m.sender,
    body: m.body,
    kind: m.kind,
    offerAmountInr: m.offerAmountInr,
    offerStatus: m.offerStatus,
    scamFlagged: m.scamFlagged,
    createdAt: new Date(m.createdAt).toISOString(),
  };
}
