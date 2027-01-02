import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getMarketplaceConfigForViewer } from "@/lib/marketplaceConfig";
import { safeParseSpecRecord, safeParseStringArray } from "@/lib/catalogUtils";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const scope = searchParams.get("scope") || "categories";
  const verticalFilter = (searchParams.get("verticalId") || "").trim();
  const q = (searchParams.get("q") || "").trim();

  try {
    if (scope === "categories") {
      const user = await getCurrentUser();
      const config = await getMarketplaceConfigForViewer(Boolean(user?.isAdmin));
      const categories = verticalFilter
        ? config.categories.filter((c) => c.verticalId === verticalFilter)
        : config.categories;
      return NextResponse.json({ categories });
    }

    if (scope === "brands") {
      const deviceTypeId = (searchParams.get("deviceTypeId") || "").trim();
      if (!deviceTypeId) {
        return NextResponse.json({ error: "deviceTypeId is required" }, { status: 400 });
      }

      const brands = await prisma.catalogBrand.findMany({
        where: {
          isActive: true,
          status: "APPROVED",
          categoryLinks: { some: { deviceTypeId } },
          ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
        },
        orderBy: [{ isRegional: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          isRegional: true,
        },
      });

      return NextResponse.json({ brands });
    }

    if (scope === "models") {
      const deviceTypeId = (searchParams.get("deviceTypeId") || "").trim();
      const brandId = (searchParams.get("brandId") || "").trim();
      if (!deviceTypeId || !brandId) {
        return NextResponse.json(
          { error: "deviceTypeId and brandId are required" },
          { status: 400 }
        );
      }

      const models = await prisma.catalogModel.findMany({
        where: {
          deviceTypeId,
          brandId,
          isActive: true,
          status: "APPROVED",
          ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
        },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          defaultSpecsJson: true,
          _count: { select: { variants: { where: { isActive: true } } } },
        },
      });

      return NextResponse.json({
        models: models.map((m) => ({
          id: m.id,
          name: m.name,
          defaultSpecs: safeParseSpecRecord(m.defaultSpecsJson),
          variantsCount: m._count.variants,
        })),
      });
    }

    if (scope === "variants") {
      const modelId = (searchParams.get("modelId") || "").trim();
      if (!modelId) {
        return NextResponse.json({ error: "modelId is required" }, { status: 400 });
      }

      const model = await prisma.catalogModel.findUnique({
        where: { id: modelId },
        select: {
          id: true,
          name: true,
          defaultSpecsJson: true,
          variants: {
            where: { isActive: true },
            orderBy: { label: "asc" },
          },
        },
      });

      if (!model) {
        return NextResponse.json({ error: "Model not found" }, { status: 404 });
      }

      const modelSpecs = safeParseSpecRecord(model.defaultSpecsJson);
      return NextResponse.json({
        modelId: model.id,
        defaultSpecs: modelSpecs,
        variants: model.variants.map((v) => ({
          id: v.id,
          label: v.label,
          storage: v.storage,
          ram: v.ram,
          colors: safeParseStringArray(v.colorsJson),
          specs: { ...modelSpecs, ...safeParseSpecRecord(v.specsJson) },
        })),
      });
    }

    return NextResponse.json({ error: "Invalid catalog scope" }, { status: 400 });
  } catch (err) {
    console.error("Catalog fetch error:", err);
    return NextResponse.json(
      { error: "Could not load product catalog right now." },
      { status: 500 }
    );
  }
}
