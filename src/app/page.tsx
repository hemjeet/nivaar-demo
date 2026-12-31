import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { publicUserSelect, serializeListing } from "@/lib/serializers";
import { MarketplaceFeed } from "@/components/MarketplaceFeed";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  const savedRows = user
    ? await prisma.savedListing.findMany({
        where: { userId: user.id },
        select: { listingId: true },
      })
    : [];
  const savedSet = new Set(savedRows.map((s) => s.listingId));

  const rows = await prisma.listing.findMany({
    where: {
      status: { not: "SOLD" },
      approvalStatus: "APPROVED",
    },
    orderBy: [{ bumpedAt: "desc" }, { createdAt: "desc" }],
    include: {
      seller: { select: publicUserSelect },
      _count: { select: { savedBy: true } },
    },
    take: 40,
  });

  const initialListings = rows.map((r) => serializeListing(r, savedSet));

  return (
    <Suspense
      fallback={
        <div className="max-w-[1240px] mx-auto px-4 py-10 text-xs text-[#73767C]">
          Loading Nivaar marketplace...
        </div>
      }
    >
      <MarketplaceFeed initialListings={initialListings} />
    </Suspense>
  );
}
