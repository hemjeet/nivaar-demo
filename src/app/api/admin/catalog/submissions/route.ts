import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!user.isAdmin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });

  const [
    submissions,
    categoriesCount,
    deviceTypesCount,
    brandsCount,
    modelsCount,
    variantsCount,
    deviceTypes,
    existingBrands,
  ] = await Promise.all([
    prisma.catalogSubmission.findMany({
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 100,
    }),
    prisma.catalogCategory.count({ where: { isActive: true } }),
    prisma.catalogDeviceType.count({ where: { isActive: true } }),
    prisma.catalogBrand.count({ where: { isActive: true, status: "APPROVED" } }),
    prisma.catalogModel.count({ where: { isActive: true, status: "APPROVED" } }),
    prisma.catalogVariant.count({ where: { isActive: true } }),
    prisma.catalogDeviceType.findMany({
      select: { id: true, categoryId: true, label: true },
    }),
    prisma.catalogBrand.findMany({
      where: { status: "APPROVED", isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, normalizedName: true },
    }),
  ]);

  const dtMap = new Map(deviceTypes.map((d) => [d.id, d]));

  return NextResponse.json({
    stats: {
      categories: categoriesCount,
      deviceTypes: deviceTypesCount,
      brands: brandsCount,
      models: modelsCount,
      variants: variantsCount,
      pendingSubmissions: submissions.filter((s) => s.status === "PENDING").length,
    },
    brands: existingBrands.map((b) => ({ id: b.id, name: b.name })),
    submissions: submissions.map((s) => {
      const dt = dtMap.get(s.deviceTypeId);
      // Flag potential duplicates (substring or normalized match) for admin review
      const similarBrands = existingBrands
        .filter(
          (b) =>
            b.normalizedName === s.normalizedBrandName ||
            b.normalizedName.includes(s.normalizedBrandName) ||
            s.normalizedBrandName.includes(b.normalizedName)
        )
        .slice(0, 4)
        .map((b) => ({ id: b.id, name: b.name }));

      return {
        ...s,
        deviceTypeLabel: dt?.label || s.deviceTypeId,
        similarBrands,
        createdAt: s.createdAt.toISOString(),
        reviewedAt: s.reviewedAt ? s.reviewedAt.toISOString() : null,
      };
    }),
  });
}
