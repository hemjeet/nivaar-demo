import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { formatPriceWithTransaction, safeParsePhotos } from "@/lib/constants";
import { publicUserSelect, serializeListing } from "@/lib/serializers";
import {
  isStageVisible,
  loadFullMarketplaceConfig,
  resolveSpecFieldsForCategory,
  stripSensitiveSpecs,
} from "@/lib/marketplaceConfig";
import { ListingDetailClient } from "@/components/ListingDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const isDemoEnv = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  // Never index or expose metadata for demo listings or demo environments
  if (isDemoEnv || id.startsWith("demo-")) {
    return {
      title: "Listing",
      robots: { index: false, follow: false },
    };
  }

  const [row, config] = await Promise.all([
    prisma.listing.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        priceInr: true,
        transactionType: true,
        city: true,
        locality: true,
        photosJson: true,
        status: true,
        approvalStatus: true,
        verticalId: true,
        category: true,
        seller: { select: { emailVerified: true } },
      },
    }),
    loadFullMarketplaceConfig(),
  ]);

  if (
    !row ||
    row.approvalStatus !== "APPROVED" ||
    row.status !== "ACTIVE" ||
    !row.seller.emailVerified
  ) {
    return {
      title: "Listing",
      robots: { index: false, follow: false },
    };
  }

  const verticalCfg = config.verticals.find((v) => v.id === row.verticalId);
  const categoryCfg = config.categories.find((c) => c.id === row.category);
  const isPubliclyVisible =
    Boolean(verticalCfg) &&
    Boolean(categoryCfg) &&
    verticalCfg!.isEnabled &&
    verticalCfg!.rolloutStage === "public" &&
    categoryCfg!.isEnabled &&
    categoryCfg!.rolloutStage === "public";

  if (!isPubliclyVisible) {
    return {
      title: "Listing",
      robots: { index: false, follow: false },
    };
  }

  const priceText = formatPriceWithTransaction(
    row.priceInr,
    row.verticalId === "electronics" ? "SALE" : row.transactionType
  );
  const title = `${row.title} · ${priceText} in ${row.city}`;
  const cleanDesc = `${row.title} listed in ${row.locality}, ${row.city} for ${priceText}. ${row.description}`
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 155);
  const firstPhoto = safeParsePhotos(row.photosJson).find((p) =>
    p.startsWith("https://")
  );

  return {
    title,
    description: cleanDesc,
    alternates: {
      canonical: `/listings/${encodeURIComponent(row.id)}`,
    },
    openGraph: {
      type: "article",
      title,
      description: cleanDesc,
      ...(firstPhoto ? { images: [{ url: firstPhoto, alt: row.title }] } : {}),
    },
    twitter: {
      card: firstPhoto ? "summary_large_image" : "summary",
      title,
      description: cleanDesc,
    },
    robots: { index: true, follow: true },
  };
}

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, session] = await Promise.all([params, getSession()]);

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
    session && (!isOwner || row.verticalId !== "electronics")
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

  const serialized = serializeListing(row, savedSet, {
    includeModeration: isOwner || isAdmin,
  });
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
