import type { PrismaClient } from "@prisma/client";

export function normalizeCatalogKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function slugifyCatalog(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function safeParseStringArray(json: string | null | undefined): string[] {
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed)) {
      return parsed.map((v) => String(v).trim()).filter(Boolean);
    }
    return [];
  } catch {
    return [];
  }
}

export function safeParseSpecRecord(
  json: string | null | undefined
): Record<string, string> {
  if (!json) return {};
  try {
    const parsed = JSON.parse(json);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (v !== null && v !== undefined && String(v).trim() !== "") {
          out[k] = String(v).trim();
        }
      }
      return out;
    }
    return {};
  } catch {
    return {};
  }
}

/**
 * Generates a clean, standardized listing title from structured catalog selections.
 * Avoids repeating brand names (e.g. "Apple Apple iPhone 15") or blank tokens.
 */
export function buildStandardizedTitle(input: {
  brand?: string;
  model?: string;
  storage?: string;
  ram?: string;
  color?: string;
  category?: string;
}): string {
  const brand = (input.brand || "").trim();
  const model = (input.model || "").trim();
  const storage = (input.storage || "").trim();
  const ram = (input.ram || "").trim();
  const color = (input.color || "").trim();

  const parts: string[] = [];
  if (brand && model) {
    if (model.toLowerCase().startsWith(brand.toLowerCase())) {
      parts.push(model);
    } else {
      parts.push(`${brand} ${model}`);
    }
  } else if (brand || model) {
    parts.push(brand || model);
  }

  // Include storage / primary spec if not already inside model name
  if (storage && !parts.join(" ").toLowerCase().includes(storage.toLowerCase())) {
    parts.push(storage);
  }

  // Include RAM separately when relevant and distinct
  if (
    ram &&
    !["n/a", "standard", "none"].includes(ram.toLowerCase()) &&
    !parts.join(" ").toLowerCase().includes(ram.toLowerCase()) &&
    (input.category === "laptops" || input.category === "phones" || input.category === "desktops")
  ) {
    const ramToken = ram.toLowerCase().includes("ram") ? ram : `${ram} RAM`;
    parts.push(ramToken);
  }

  const base = parts.join(" ").replace(/\s+/g, " ").trim();
  if (color && !["n/a", "other"].includes(color.toLowerCase())) {
    return `${base} — ${color}`.slice(0, 120);
  }
  return base.slice(0, 120);
}

export interface BulkCatalogVariantInput {
  label?: string;
  storage?: string;
  ram?: string;
  colors?: string[];
  specs?: Record<string, string>;
}

export interface BulkCatalogModelInput {
  categoryId: string;
  deviceType: string;
  brand: string;
  isRegional?: boolean;
  model: string;
  defaultSpecs?: Record<string, string>;
  variants?: BulkCatalogVariantInput[];
}

export interface BulkCatalogImportPayload {
  categories?: Array<{
    id: string;
    slug?: string;
    label: string;
    shortLabel: string;
    description?: string;
    sortOrder?: number;
  }>;
  deviceTypes?: Array<{
    categoryId: string;
    slug?: string;
    label: string;
    specKey?: string;
    hasScreen?: boolean;
    hasBattery?: boolean;
    sortOrder?: number;
  }>;
  brandsByDeviceType?: Array<{
    categoryId: string;
    deviceType: string;
    brands: Array<string | { name: string; isRegional?: boolean }>;
  }>;
  models?: BulkCatalogModelInput[];
}

export interface BulkImportSummary {
  categoriesUpserted: number;
  deviceTypesUpserted: number;
  brandsUpserted: number;
  modelsUpserted: number;
  variantsCreated: number;
}

/**
 * Idempotent bulk catalog importer reused by BOTH the CLI seed script
 * and the Admin Bulk Catalog Import API endpoint.
 */
export async function bulkImportCatalog(
  db: PrismaClient,
  payload: BulkCatalogImportPayload
): Promise<BulkImportSummary> {
  const summary: BulkImportSummary = {
    categoriesUpserted: 0,
    deviceTypesUpserted: 0,
    brandsUpserted: 0,
    modelsUpserted: 0,
    variantsCreated: 0,
  };

  for (const cat of payload.categories || []) {
    await db.catalogCategory.upsert({
      where: { id: cat.id },
      update: {
        slug: cat.slug || cat.id,
        label: cat.label,
        shortLabel: cat.shortLabel,
        description: cat.description || "",
        sortOrder: cat.sortOrder ?? 0,
        isActive: true,
      },
      create: {
        id: cat.id,
        slug: cat.slug || cat.id,
        label: cat.label,
        shortLabel: cat.shortLabel,
        description: cat.description || "",
        sortOrder: cat.sortOrder ?? 0,
        isActive: true,
      },
    });
    summary.categoriesUpserted++;
  }

  const deviceTypeCache = new Map<string, string>();
  const resolveDeviceTypeId = async (categoryId: string, label: string) => {
    const slug = slugifyCatalog(label);
    const cacheKey = `${categoryId}:${slug}`;
    const hit = deviceTypeCache.get(cacheKey);
    if (hit) return hit;
    const row = await db.catalogDeviceType.findUnique({
      where: { categoryId_slug: { categoryId, slug } },
      select: { id: true },
    });
    if (row) {
      deviceTypeCache.set(cacheKey, row.id);
      return row.id;
    }
    return null;
  };

  for (const dt of payload.deviceTypes || []) {
    const slug = dt.slug || slugifyCatalog(dt.label);
    const row = await db.catalogDeviceType.upsert({
      where: { categoryId_slug: { categoryId: dt.categoryId, slug } },
      update: {
        label: dt.label,
        specKey: dt.specKey || "",
        hasScreen: Boolean(dt.hasScreen),
        hasBattery: Boolean(dt.hasBattery),
        sortOrder: dt.sortOrder ?? 0,
        isActive: true,
      },
      create: {
        categoryId: dt.categoryId,
        slug,
        label: dt.label,
        specKey: dt.specKey || "",
        hasScreen: Boolean(dt.hasScreen),
        hasBattery: Boolean(dt.hasBattery),
        sortOrder: dt.sortOrder ?? 0,
        isActive: true,
      },
      select: { id: true },
    });
    deviceTypeCache.set(`${dt.categoryId}:${slug}`, row.id);
    summary.deviceTypesUpserted++;
  }

  const brandCache = new Map<string, string>();
  const ensureBrand = async (rawName: string, isRegional = false) => {
    const name = rawName.trim();
    const norm = normalizeCatalogKey(name);
    const hit = brandCache.get(norm);
    if (hit) return hit;
    const row = await db.catalogBrand.upsert({
      where: { normalizedName: norm },
      update: {
        isActive: true,
        status: "APPROVED",
        ...(isRegional ? { isRegional: true } : {}),
      },
      create: {
        name,
        normalizedName: norm,
        status: "APPROVED",
        isRegional,
        isActive: true,
      },
      select: { id: true },
    });
    brandCache.set(norm, row.id);
    summary.brandsUpserted++;
    return row.id;
  };

  for (const group of payload.brandsByDeviceType || []) {
    const dtId = await resolveDeviceTypeId(group.categoryId, group.deviceType);
    if (!dtId) continue;
    for (const entry of group.brands) {
      const name = typeof entry === "string" ? entry : entry.name;
      const isRegional = typeof entry === "string" ? false : Boolean(entry.isRegional);
      const brandId = await ensureBrand(name, isRegional);
      await db.catalogBrandCategory.upsert({
        where: { brandId_deviceTypeId: { brandId, deviceTypeId: dtId } },
        update: {},
        create: { brandId, deviceTypeId: dtId },
      });
    }
  }

  for (const m of payload.models || []) {
    const dtId = await resolveDeviceTypeId(m.categoryId, m.deviceType);
    if (!dtId) continue;
    const brandId = await ensureBrand(m.brand, Boolean(m.isRegional));
    await db.catalogBrandCategory.upsert({
      where: { brandId_deviceTypeId: { brandId, deviceTypeId: dtId } },
      update: {},
      create: { brandId, deviceTypeId: dtId },
    });

    const modelName = m.model.trim();
    const normModel = normalizeCatalogKey(modelName);
    const modelRow = await db.catalogModel.upsert({
      where: {
        deviceTypeId_brandId_normalizedName: {
          deviceTypeId: dtId,
          brandId,
          normalizedName: normModel,
        },
      },
      update: {
        status: "APPROVED",
        isActive: true,
        defaultSpecsJson: JSON.stringify(m.defaultSpecs || {}),
      },
      create: {
        deviceTypeId: dtId,
        brandId,
        name: modelName,
        normalizedName: normModel,
        status: "APPROVED",
        defaultSpecsJson: JSON.stringify(m.defaultSpecs || {}),
        isActive: true,
      },
      select: { id: true },
    });
    summary.modelsUpserted++;

    if (m.variants && m.variants.length > 0) {
      const existing = await db.catalogVariant.findMany({
        where: { modelId: modelRow.id },
        select: { id: true, label: true, storage: true, ram: true },
      });
      const existingKeys = new Set(
        existing.map(
          (v) =>
            `${normalizeCatalogKey(v.storage)}|${normalizeCatalogKey(v.ram)}|${normalizeCatalogKey(v.label)}`
        )
      );

      for (const v of m.variants) {
        const storage = (v.storage || "").trim();
        const ram = (v.ram || "").trim();
        const label =
          (v.label || "").trim() ||
          [storage, ram].filter(Boolean).join(" / ") ||
          "Standard";
        const key = `${normalizeCatalogKey(storage)}|${normalizeCatalogKey(ram)}|${normalizeCatalogKey(label)}`;
        if (existingKeys.has(key)) continue;
        await db.catalogVariant.create({
          data: {
            modelId: modelRow.id,
            label,
            storage,
            ram,
            colorsJson: JSON.stringify(v.colors || []),
            specsJson: JSON.stringify(v.specs || {}),
            isActive: true,
          },
        });
        existingKeys.add(key);
        summary.variantsCreated++;
      }
    }
  }

  return summary;
}
