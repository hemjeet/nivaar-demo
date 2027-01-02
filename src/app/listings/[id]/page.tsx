import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { publicUserSelect, serializeListing } from "@/lib/serializers";
import {
  isStageVisible,
  loadFullMarketplaceConfig,
  resolveSpecFieldsForCategory,
  stripSensitiveSpecs,
} from "@/lib/marketplaceConfig";
import { ListingDetailClient } from "@/components/ListingDetailClient";

export const dynamic = "force-dynamic";

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, session] = await Promise.all([params, getSession()]);

  // Run listing fetch + saved lookup + config fetch in parallel (zero sequential waterfall!)
  const [row, saved, config] = await Promise.all([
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
    loadFullMarketplaceConfig(),
  ]);

  if (!row) notFound();

  const isOwner = session?.userId === row.sellerId;
  const adminRow =
    session && !isOwner
      ? await prisma.user.findUnique({
          where: { id: session.userId },
          select: { isAdmin: true },
        })
      : session && row.verticalId !== "electronics"
        ? await prisma.user.findUnique({
            where: { id: session.userId },
            select: { isAdmin: true },
          })
        : null;
  const isAdmin = Boolean(adminRow?.isAdmin);

  if (row.approvalStatus !== "APPROVED" && !isOwner && !isAdmin) {
    notFound();
  }

  const verticalCfg = config.verticals.find((v) => v.id === row.verticalId) || null;
  const categoryCfg = config.categories.find((c) => c.id === row.category) || null;
  const isVisible =
    Boolean(verticalCfg) &&
    Boolean(categoryCfg) &&
    isStageVisible(
      verticalCfg!.id,
      verticalCfg!.isEnabled,
      verticalCfg!.rolloutStage,
      isAdmin
    ) &&
    isStageVisible(
      categoryCfg!.id,
      categoryCfg!.isEnabled,
      categoryCfg!.rolloutStage,
      isAdmin
    );

  if (!isVisible && !isOwner && !isAdmin) {
    notFound();
  }

  const resolvedFields = resolveSpecFieldsForCategory(
    config.specFields,
    row.verticalId,
    row.category
  );

  const savedSet = new Set<string>();
  if (saved) savedSet.add(id);

  const serialized = serializeListing(row, savedSet);
  serialized.categorySpecs = stripSensitiveSpecs(
    resolvedFields,
    serialized.categorySpecs
  );

  return (
    <ListingDetailClient
      initialListing={serialized}
      verticalConfig={verticalCfg}
      categoryConfig={categoryCfg}
      specFields={resolvedFields}
    />
  );
}
