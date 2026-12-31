import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { publicUserSelect, serializeListing } from "@/lib/serializers";
import { MarketplaceFeed } from "@/components/MarketplaceFeed";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSession();

  // Parallel DB queries — eliminates sequential waterfall on initial page load
  const [savedRows, rows] = await Promise.all([
    session
      ? prisma.savedListing.findMany({
          where: { userId: session.userId },
          select: { listingId: true },
        })
      : Promise.resolve([]),
    prisma.listing.findMany({
      where: {
        status: { not: "SOLD" },
        approvalStatus: "APPROVED",
        // Consistent with Nivaar's verified-sellers-only marketplace policy
        seller: { aadhaarVerified: true },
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
  const initialListings = rows.map((r) => serializeListing(r, savedSet));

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
      <MarketplaceFeed initialListings={initialListings} />
    </Suspense>
  );
}
