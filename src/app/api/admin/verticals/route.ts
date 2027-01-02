import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  invalidateMarketplaceConfigCache,
  loadFullMarketplaceConfig,
} from "@/lib/marketplaceConfig";

export const dynamic = "force-dynamic";

const updateVerticalSchema = z.object({
  id: z.string().min(2).max(50),
  isEnabled: z.boolean().optional(),
  rolloutStage: z.enum(["off", "admin_only", "beta", "public"]).optional(),
  maxActiveListings: z.coerce.number().int().min(1).max(25).optional(),
  minPhotos: z.coerce.number().int().min(2).max(6).optional(),
  maxPhotos: z.coerce.number().int().min(2).max(20).optional(),
  maxPriceInr: z.coerce.number().int().min(1000).max(1000000000).optional(),
  transactionTypes: z
    .array(z.enum(["SALE", "RENT", "LEASE", "PG"]))
    .min(1, "Select at least one transaction type")
    .optional(),
  supportsPriceEstimate: z.boolean().optional(),
  safetyNotice: z.string().trim().max(400).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!user.isAdmin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });

  const [full, auditLogs] = await Promise.all([
    loadFullMarketplaceConfig(),
    prisma.configAuditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  return NextResponse.json({
    verticals: full.verticals,
    categories: full.categories,
    specFields: full.specFields,
    auditLogs,
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!user.isAdmin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const rl = await checkRateLimit(`admin-cfg:${user.id}`, 60, 60);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Admin rate limit reached" }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = updateVerticalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid vertical update" },
      { status: 400 }
    );
  }

  const { id, ...updates } = parsed.data;
  const existing = await prisma.marketplaceVertical.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Vertical not found" }, { status: 404 });
  }

  if (
    updates.minPhotos !== undefined &&
    updates.maxPhotos !== undefined &&
    updates.minPhotos > updates.maxPhotos
  ) {
    return NextResponse.json(
      { error: "Minimum photos cannot exceed maximum photos." },
      { status: 400 }
    );
  }

  const nextMinPhotos = updates.minPhotos ?? existing.minPhotos;
  const nextMaxPhotos = updates.maxPhotos ?? existing.maxPhotos;
  if (nextMinPhotos > nextMaxPhotos) {
    return NextResponse.json(
      { error: "Minimum photos cannot exceed maximum photos." },
      { status: 400 }
    );
  }

  const updated = await prisma.marketplaceVertical.update({
    where: { id },
    data: {
      ...(updates.isEnabled !== undefined ? { isEnabled: updates.isEnabled } : {}),
      ...(updates.rolloutStage ? { rolloutStage: updates.rolloutStage } : {}),
      ...(updates.maxActiveListings !== undefined
        ? { maxActiveListings: updates.maxActiveListings }
        : {}),
      ...(updates.minPhotos !== undefined ? { minPhotos: updates.minPhotos } : {}),
      ...(updates.maxPhotos !== undefined ? { maxPhotos: updates.maxPhotos } : {}),
      ...(updates.maxPriceInr !== undefined ? { maxPriceInr: updates.maxPriceInr } : {}),
      ...(updates.transactionTypes
        ? { transactionTypes: updates.transactionTypes as Prisma.InputJsonValue }
        : {}),
      ...(updates.supportsPriceEstimate !== undefined
        ? { supportsPriceEstimate: updates.supportsPriceEstimate }
        : {}),
      ...(updates.safetyNotice !== undefined ? { safetyNotice: updates.safetyNotice } : {}),
    },
  });

  await prisma.configAuditLog.create({
    data: {
      actorUserId: user.id,
      entityType: "MarketplaceVertical",
      entityId: id,
      action: "UPDATE",
      beforeJson: {
        isEnabled: existing.isEnabled,
        rolloutStage: existing.rolloutStage,
        maxActiveListings: existing.maxActiveListings,
        minPhotos: existing.minPhotos,
        maxPhotos: existing.maxPhotos,
        maxPriceInr: existing.maxPriceInr,
        transactionTypes: existing.transactionTypes,
        supportsPriceEstimate: existing.supportsPriceEstimate,
      } as Prisma.InputJsonValue,
      afterJson: updates as Prisma.InputJsonValue,
    },
  });

  invalidateMarketplaceConfigCache();
  return NextResponse.json({ vertical: updated });
}
