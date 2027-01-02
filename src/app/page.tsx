import type { Metadata } from "next";
import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { publicUserSelect, serializeListing } from "@/lib/serializers";
import {
  getMarketplaceConfigForViewer,
  resolveSpecFieldsForCategory,
  stripSensitiveSpecs,
} from "@/lib/marketplaceConfig";
import { MarketplaceFeed } from "@/components/MarketplaceFeed";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const session = await getSession();
  const userRow = session
    ? await prisma.user.findUnique({
        where: { id: session.userId },
        select: { isAdmin: true },
      })
    : null;
  const isAdmin = Boolean(userRow?.isAdmin);
  const config = await getMarketplaceConfigForViewer(isAdmin);
  const visibleVerticalIds = config.verticals.map((v) => v.id);
  const visibleCategoryIds = config.categories.map((c) => c.id);

  // Parallel DB queries — eliminates sequential waterfall on initial page load
  const [savedRows, rows] = await Promise.all([
    session
      ? prisma.savedListing.findMany({
          where: { userId: session.userId },
          select: { listingId: true },
        })
      : Promise.resolve([]),
    visibleVerticalIds.length === 0 || visibleCategoryIds.length === 0
      ? Promise.resolve([])
      : prisma.listing.findMany({
          where: {
            status: { not: "SOLD" },
            approvalStatus: "APPROVED",
            verticalId: { in: visibleVerticalIds },
            category: { in: visibleCategoryIds },
            // Consistent with Nivaar's email-verified sellers MVP policy
            seller: { emailVerified: true },
          },
          orderBy: [{ bumpedAt: "desc" }, { createdAt: "desc" }],
          include: {
            seller: { select: publicUserSelect },
            _count: { select: { savedBy: true } },
          },
          take: 40,
        }),
  ]);

  const savedSet = new Set(savedRows.map((s) => s.listingId));
  const initialListings = rows.map((r) => {
    const serialized = serializeListing(r, savedSet);
    const fields = resolveSpecFieldsForCategory(
      config.specFields,
      serialized.verticalId || "electronics",
      serialized.category
    );
    serialized.categorySpecs = stripSensitiveSpecs(fields, serialized.categorySpecs);
    return serialized;
  });

  return (
    <Suspense
      fallback={
        <div className="max-w-[1240px] mx-auto px-4 py-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="card-surface p-2 space-y-2.5">
              <div className="aspect-square rounded-[12px] skeleton" />
              <div className="h-4 w-4/5 rounded skeleton" />
              <div className="h-5 w-2/5 rounded skeleton" />
            </div>
          ))}
        </div>
      }
    >
      <MarketplaceFeed initialListings={initialListings} initialConfig={config} />
    </Suspense>
  );
}
