import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { publicUserSelect, serializeListing } from "@/lib/serializers";
import { ListingDetailClient } from "@/components/ListingDetailClient";

export const dynamic = "force-dynamic";

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, session] = await Promise.all([params, getSession()]);

  // Run listing fetch + saved lookup in parallel (zero sequential DB waterfall!)
  const [row, saved] = await Promise.all([
    prisma.listing.findUnique({
      where: { id },
      include: {
        seller: { select: publicUserSelect },
        _count: { select: { savedBy: true } },
      },
    }),
    session
      ? prisma.savedListing.findUnique({
          where: { userId_listingId: { userId: session.userId, listingId: id } },
          select: { listingId: true },
        })
      : Promise.resolve(null),
  ]);

  if (!row) notFound();

  // Only check full user row if listing isn't publicly approved (zero overhead on normal approved listings)
  if (row.approvalStatus !== "APPROVED") {
    const isOwner = session?.userId === row.sellerId;
    if (!isOwner) {
      const adminRow = session
        ? await prisma.user.findUnique({
            where: { id: session.userId },
            select: { isAdmin: true },
          })
        : null;
      if (!adminRow?.isAdmin) notFound();
    }
  }

  const savedSet = new Set<string>();
  if (saved) savedSet.add(id);

  return <ListingDetailClient initialListing={serializeListing(row, savedSet)} />;
}
