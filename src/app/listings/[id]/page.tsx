import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { publicUserSelect, serializeListing } from "@/lib/serializers";
import { ListingDetailClient } from "@/components/ListingDetailClient";

export const dynamic = "force-dynamic";

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();

  const row = await prisma.listing.findUnique({
    where: { id },
    include: {
      seller: { select: publicUserSelect },
      _count: { select: { savedBy: true } },
    },
  });

  if (!row) notFound();

  const savedSet = new Set<string>();
  if (user) {
    const saved = await prisma.savedListing.findUnique({
      where: { userId_listingId: { userId: user.id, listingId: id } },
    });
    if (saved) savedSet.add(id);
  }

  return <ListingDetailClient initialListing={serializeListing(row, savedSet)} />;
}
