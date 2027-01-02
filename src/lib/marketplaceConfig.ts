import { prisma } from "./db";
import type {
  CategoryConfigDTO,
  MarketplaceConfigDTO,
  RolloutStage,
  SpecFieldConfigDTO,
  VerticalDTO,
} from "./types";

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

// Sensitive identifier patterns — never allow full vehicle plates, VIN/chassis, Aadhaar, or PAN in public specs/text
const FULL_VEHICLE_PLATE_RE =
  /\b[A-Z]{2}[\s-]?\d{1,2}[A-Z]?[\s-]?[A-Z]{1,3}[\s-]?\d{4}\b/i;
const BH_VEHICLE_PLATE_RE = /\b\d{2}[\s-]?BH[\s-]?\d{4}[\s-]?[A-HJ-NP-Z]{1,2}\b/i;
const VIN_CHASSIS_RE = /\b[A-HJ-NPR-Z0-9]{17}\b/g;
const AADHAAR_RE = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
const PAN_RE = /\b[A-Z]{5}\d{4}[A-Z]\b/i;

export const TRANSACTION_LABELS: Record<string, string> = {
  SALE: "For Sale",
  RENT: "For Rent",
  LEASE: "For Lease",
  PG: "PG / Shared",
};

export function detectSensitiveAssetIdentifier(text: string): string | null {
  if (!text) return null;
  if (FULL_VEHICLE_PLATE_RE.test(text) || BH_VEHICLE_PLATE_RE.test(text)) {
    return "Please remove full vehicle registration plate numbers — only select the 2-letter RTO state code.";
  }
  const vinMatches = text.match(VIN_CHASSIS_RE);
  if (vinMatches?.some((tok) => /[A-Z]/i.test(tok) && /\d/.test(tok))) {
    return "Please remove 17-character chassis/VIN numbers — keep vehicle identifiers private.";
  }
  if (AADHAAR_RE.test(text)) {
    return "Please remove Aadhaar / 12-digit ID numbers to protect your privacy.";
  }
  if (PAN_RE.test(text)) {
    return "Please remove PAN numbers to protect your privacy.";
  }
  return null;
}

function getDisabledEnvSet(): Set<string> {
  const raw = process.env.DISABLED_VERTICALS || "";
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

function safeJsonArray(val: unknown): string[] {
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  if (typeof val === "string") {
    try {
      const p = JSON.parse(val);
      if (Array.isArray(p)) return p.map((v) => String(v).trim()).filter(Boolean);
    } catch {}
  }
  return [];
}

function safeJsonObject(val: unknown): Record<string, unknown> {
  if (val && typeof val === "object" && !Array.isArray(val)) {
    return val as Record<string, unknown>;
  }
  if (typeof val === "string") {
    try {
      const p = JSON.parse(val);
      if (p && typeof p === "object" && !Array.isArray(p)) return p as Record<string, unknown>;
    } catch {}
  }
  return {};
}

function toRolloutStage(raw: string): RolloutStage {
  if (raw === "public" || raw === "beta" || raw === "admin_only" || raw === "off") {
    return raw;
  }
  return "off";
}

export interface FullMarketplaceConfig {
  verticals: VerticalDTO[];
  categories: CategoryConfigDTO[];
  specFields: SpecFieldConfigDTO[];
  fetchedAt: number;
}

let cachedConfig: FullMarketplaceConfig | null = null;
const CACHE_TTL_MS = 30_000;

export function invalidateMarketplaceConfigCache() {
  cachedConfig = null;
}

export async function loadFullMarketplaceConfig(): Promise<FullMarketplaceConfig> {
  if (cachedConfig && Date.now() - cachedConfig.fetchedAt < CACHE_TTL_MS) {
    return cachedConfig;
  }

  const [vRows, cRows, sfRows] = await Promise.all([
    prisma.marketplaceVertical.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.catalogCategory.findMany({
      where: { isActive: true },
      orderBy: [{ verticalId: "asc" }, { sortOrder: "asc" }],
      include: {
        deviceTypes: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            categoryId: true,
            slug: true,
            label: true,
            specKey: true,
            hasScreen: true,
            hasBattery: true,
          },
        },
      },
    }),
    prisma.categorySpecField.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  const verticals: VerticalDTO[] = vRows.map((v) => ({
    id: v.id,
    slug: v.slug,
    label: v.label,
    shortLabel: v.shortLabel,
    description: v.description,
    iconKey: v.iconKey,
    sortOrder: v.sortOrder,
    isEnabled: v.isEnabled,
    rolloutStage: toRolloutStage(v.rolloutStage),
    maxActiveListings: v.maxActiveListings,
    minPhotos: v.minPhotos,
    maxPhotos: v.maxPhotos,
    maxPriceInr: v.maxPriceInr,
    transactionTypes: safeJsonArray(v.transactionTypes),
    supportsPriceEstimate: v.supportsPriceEstimate,
    cardLayout: v.cardLayout,
    safetyNotice: v.safetyNotice,
    config: safeJsonObject(v.configJson),
  }));

  const specFields: SpecFieldConfigDTO[] = sfRows.map((sf) => ({
    id: sf.id,
    verticalId: sf.verticalId,
    categoryId: sf.categoryId,
    fieldKey: sf.fieldKey,
    label: sf.label,
    placeholder: sf.placeholder,
    fieldType: sf.fieldType as SpecFieldConfigDTO["fieldType"],
    options: safeJsonArray(sf.optionsJson),
    unit: sf.unit,
    required: sf.required,
    isFilterable: sf.isFilterable,
    filterType: sf.filterType as SpecFieldConfigDTO["filterType"],
    showOnCard: sf.showOnCard,
    cardOrder: sf.cardOrder,
    specGroup: sf.specGroup,
    validation: safeJsonObject(sf.validationJson),
    isSensitive: sf.isSensitive,
    allowOther: sf.allowOther,
    sortOrder: sf.sortOrder,
    isActive: sf.isActive,
  }));

  const categories: CategoryConfigDTO[] = cRows.map((c) => ({
    id: c.id,
    slug: c.slug,
    verticalId: c.verticalId,
    label: c.label,
    shortLabel: c.shortLabel,
    description: c.description,
    iconKey: c.iconKey,
    sortOrder: c.sortOrder,
    isEnabled: c.isEnabled,
    rolloutStage: toRolloutStage(c.rolloutStage),
    supportsCatalog: c.supportsCatalog,
    formConfig: safeJsonObject(c.formConfigJson),
    deviceTypes: c.deviceTypes,
  }));

  cachedConfig = { verticals, categories, specFields, fetchedAt: Date.now() };
  return cachedConfig;
}

export function isStageVisible(
  id: string,
  isEnabled: boolean,
  stage: RolloutStage,
  isAdmin: boolean
): boolean {
  const envDisabled = getDisabledEnvSet();
  if (envDisabled.has(id.toLowerCase())) return false;
  if (!isEnabled || stage === "off") return false;
  if (stage === "public" || stage === "beta") return true;
  if (stage === "admin_only") return isAdmin;
  return false;
}

export async function getMarketplaceConfigForViewer(
  isAdmin: boolean
): Promise<MarketplaceConfigDTO> {
  const full = await loadFullMarketplaceConfig();
  const visibleVerticals = full.verticals.filter((v) =>
    isStageVisible(v.id, v.isEnabled, v.rolloutStage, isAdmin)
  );
  const visibleVerticalIds = new Set(visibleVerticals.map((v) => v.id));

  const visibleCategories = full.categories.filter(
    (c) =>
      visibleVerticalIds.has(c.verticalId) &&
      isStageVisible(c.id, c.isEnabled, c.rolloutStage, isAdmin)
  );
  const visibleCategoryIds = new Set(visibleCategories.map((c) => c.id));

  const visibleSpecs = full.specFields.filter(
    (sf) =>
      (sf.categoryId && visibleCategoryIds.has(sf.categoryId)) ||
      (!sf.categoryId && sf.verticalId && visibleVerticalIds.has(sf.verticalId))
  );

  return {
    verticals: visibleVerticals,
    categories: visibleCategories,
    specFields: visibleSpecs,
  };
}

/** Merges vertical-level shared specs with category-specific specs (category overrides vertical). */
export function resolveSpecFieldsForCategory(
  allFields: SpecFieldConfigDTO[],
  verticalId: string,
  categoryId: string
): SpecFieldConfigDTO[] {
  const map = new Map<string, SpecFieldConfigDTO>();
  for (const sf of allFields) {
    if (!sf.isActive) continue;
    if (!sf.categoryId && sf.verticalId === verticalId) {
      map.set(sf.fieldKey, sf);
    }
  }
  for (const sf of allFields) {
    if (!sf.isActive) continue;
    if (sf.categoryId === categoryId) {
      map.set(sf.fieldKey, sf);
    }
  }
  return Array.from(map.values()).sort((a, b) => a.sortOrder - b.sortOrder);
}

export function stripSensitiveSpecs(
  fields: SpecFieldConfigDTO[],
  specs: Record<string, string>
): Record<string, string> {
  const sensitiveKeys = new Set(fields.filter((f) => f.isSensitive).map((f) => f.fieldKey));
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(specs)) {
    if (FORBIDDEN_KEYS.has(k) || sensitiveKeys.has(k)) continue;
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      out[k] = String(v).trim();
    }
  }
  return out;
}

export interface DynamicSpecValidationResult {
  ok: boolean;
  sanitized: Record<string, string>;
  error?: string;
  missing: string[];
}

/**
 * Strictly validates dynamic category specs against DB CategorySpecField definitions.
 * Prevents unknown keys, prototype pollution, option spoofing, out-of-range numbers,
 * and accidental submission of sensitive IDs (full vehicle plates, VIN, Aadhaar, PAN).
 */
export function validateDynamicCategorySpecs(
  fields: SpecFieldConfigDTO[],
  rawInput: Record<string, unknown> | null | undefined
): DynamicSpecValidationResult {
  const input = rawInput && typeof rawInput === "object" && !Array.isArray(rawInput)
    ? rawInput
    : {};

  const inputKeys = Object.keys(input);
  if (inputKeys.length > 35) {
    return { ok: false, sanitized: {}, error: "Too many specification fields.", missing: [] };
  }
  for (const k of inputKeys) {
    if (FORBIDDEN_KEYS.has(k)) {
      return { ok: false, sanitized: {}, error: "Invalid specification key.", missing: [] };
    }
  }

  const fieldMap = new Map(fields.map((f) => [f.fieldKey, f]));
  const sanitized: Record<string, string> = {};
  const missing: string[] = [];

  // Preserve valid legacy keys quietly only when a category has zero DB specs yet
  if (fields.length === 0) {
    for (const [k, v] of Object.entries(input)) {
      if (FORBIDDEN_KEYS.has(k)) continue;
      if (v === null || v === undefined) continue;
      const str = String(v).trim().slice(0, 200);
      if (str) sanitized[k] = str;
    }
    return { ok: true, sanitized, missing: [] };
  }

  for (const field of fields) {
    const raw = input[field.fieldKey];
    const str = raw === undefined || raw === null ? "" : String(raw).trim();

    if (!str) {
      if (field.required) missing.push(field.label);
      continue;
    }

    const vRule = field.validation || {};
    const maxLen = typeof vRule.maxLen === "number" ? vRule.maxLen : 220;

    if (field.fieldType === "number" || field.fieldType === "year") {
      const num = Number(str.replace(/,/g, ""));
      if (Number.isNaN(num)) {
        return {
          ok: false,
          sanitized: {},
          error: `${field.label} must be a valid number.`,
          missing: [],
        };
      }
      if (typeof vRule.min === "number" && num < vRule.min) {
        return {
          ok: false,
          sanitized: {},
          error: `${field.label} must be at least ${vRule.min}.`,
          missing: [],
        };
      }
      if (typeof vRule.max === "number" && num > vRule.max) {
        return {
          ok: false,
          sanitized: {},
          error: `${field.label} cannot exceed ${vRule.max}.`,
          missing: [],
        };
      }
      sanitized[field.fieldKey] = String(num);
    } else if (field.fieldType === "select") {
      const allowed = field.options.some(
        (opt) => opt.toLowerCase() === str.toLowerCase()
      );
      if (!allowed && !field.allowOther) {
        return {
          ok: false,
          sanitized: {},
          error: `Please pick a valid option for ${field.label}.`,
          missing: [],
        };
      }
      if (str.length > 80) {
        return {
          ok: false,
          sanitized: {},
          error: `${field.label} is too long (max 80 chars).`,
          missing: [],
        };
      }
      const piiErr = detectSensitiveAssetIdentifier(str);
      if (piiErr) {
        return { ok: false, sanitized: {}, error: piiErr, missing: [] };
      }
      sanitized[field.fieldKey] = str;
    } else {
      if (str.length > maxLen) {
        return {
          ok: false,
          sanitized: {},
          error: `${field.label} is too long (max ${maxLen} chars).`,
          missing: [],
        };
      }
      const piiErr = detectSensitiveAssetIdentifier(str);
      if (piiErr) {
        return { ok: false, sanitized: {}, error: piiErr, missing: [] };
      }
      sanitized[field.fieldKey] = str;
    }
  }

  // Silently ignore unknown non-empty keys only? No — reject unexpected keys to block injection/spoofing.
  const unknown = inputKeys.filter((k) => {
    const val = input[k];
    if (val === undefined || val === null || String(val).trim() === "") return false;
    return !fieldMap.has(k);
  });
  if (unknown.length > 0) {
    return {
      ok: false,
      sanitized: {},
      error: `Unexpected specification field(s): ${unknown.slice(0, 3).join(", ")}`,
      missing: [],
    };
  }

  if (missing.length > 0) {
    return {
      ok: false,
      sanitized,
      error: `Missing mandatory fields: ${missing.join(", ")}`,
      missing,
    };
  }

  return { ok: true, sanitized, missing: [] };
}

export function buildVerticalListingTitle(input: {
  verticalId: string;
  categoryLabel: string;
  brand?: string;
  model?: string;
  storage?: string;
  ram?: string;
  color?: string;
  purchaseYear?: number;
  locality?: string;
  specs?: Record<string, string>;
  fallbackTitle?: string;
}): string {
  const brand = (input.brand || "").trim();
  const model = (input.model || "").trim();
  const locality = (input.locality || "").trim();
  const specs = input.specs || {};

  if (input.verticalId === "vehicles") {
    const yr = input.purchaseYear ? String(input.purchaseYear) : "";
    const parts = [yr, brand, model, input.storage || ""].filter(Boolean);
    return (parts.join(" ").replace(/\s+/g, " ").trim() || input.fallbackTitle || "").slice(0, 120);
  }

  if (input.verticalId === "properties") {
    const bhk = specs.bhk || specs.roomSharing || input.storage || "";
    const head = (input.fallbackTitle || "").trim();
    if (head.length >= 6) return head.slice(0, 120);
    const label = bhk ? `${bhk} ${input.categoryLabel}` : input.categoryLabel;
    const base = locality ? `${label} in ${locality}` : label;
    return base.slice(0, 120);
  }

  if (input.verticalId === "furniture-home") {
    const size = specs.sizeOrSeating || input.storage || "";
    const mat = specs.material || "";
    const name = model || input.fallbackTitle || input.categoryLabel;
    const parts = [brand, size && !name.toLowerCase().includes(size.toLowerCase()) ? size : "", mat && !name.toLowerCase().includes(mat.toLowerCase()) ? mat.split(" / ")[0] : "", name].filter(Boolean);
    return parts.join(" ").replace(/\s+/g, " ").trim().slice(0, 120);
  }

  return (input.fallbackTitle || `${brand} ${model} ${input.storage || ""}`.trim()).slice(0, 120);
}
