import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { loadFullMarketplaceConfig } from "@/lib/marketplaceConfig";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  if (isDemo) return [];

  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://www.nivaarmarketplace.in"
  ).replace(/\/+$/, "");

  const staticEntries: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: "hourly", priority: 1.0 },
    { url: `${baseUrl}/verify`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/terms`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${baseUrl}/privacy`, changeFrequency: "monthly", priority: 0.3 },
  ];

  try {
    const config = await loadFullMarketplaceConfig();
    const publicVerticalIds = config.verticals
      .filter((v) => v.isEnabled && v.rolloutStage === "public")
      .map((v) => v.id);
    const publicCategoryIds = config.categories
      .filter((c) => c.isEnabled && c.rolloutStage === "public")
      .map((c) => c.id);

    if (publicVerticalIds.length === 0 || publicCategoryIds.length === 0) {
      return staticEntries;
    }

    const listings = await prisma.listing.findMany({
      where: {
        status: "ACTIVE",
        approvalStatus: "APPROVED",
        verticalId: { in: publicVerticalIds },
        category: { in: publicCategoryIds },
        seller: { emailVerified: true },
        NOT: { id: { startsWith: "demo-" } },
      },
      select: {
        id: true,
        bumpedAt: true,
        createdAt: true,
      },
      orderBy: { bumpedAt: "desc" },
      take: 5000,
    });

    const listingEntries: MetadataRoute.Sitemap = listings.map((l) => ({
      url: `${baseUrl}/listings/${encodeURIComponent(l.id)}`,
      lastModified: l.bumpedAt || l.createdAt,
      changeFrequency: "daily",
      priority: 0.7,
    }));

    return [...staticEntries, ...listingEntries];
  } catch {
    return staticEntries;
  }
}
