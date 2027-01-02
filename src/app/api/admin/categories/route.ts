import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { invalidateMarketplaceConfigCache } from "@/lib/marketplaceConfig";

export const dynamic = "force-dynamic";

const patchCategorySchema = z.object({
  id: z.string().min(2).max(60),
  label: z.string().trim().min(2).max(80).optional(),
  shortLabel: z.string().trim().min(2).max(40).optional(),
  isEnabled: z.boolean().optional(),
  rolloutStage: z.enum(["off", "admin_only", "beta", "public"]).optional(),
  supportsCatalog: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
});

const createCategorySchema = z.object({
  id: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens only"),
  verticalId: z.string().trim().min(2).max(50),
  label: z.string().trim().min(2).max(80),
  shortLabel: z.string().trim().min(2).max(40),
  description: z.string().trim().max(240).optional().default(""),
  iconKey: z.string().trim().max(40).optional().default("tag"),
  sortOrder: z.coerce.number().int().min(0).max(999).optional().default(50),
  rolloutStage: z.enum(["off", "admin_only", "beta", "public"]).optional().default("admin_only"),
  supportsCatalog: z.boolean().optional().default(false),
});

async function checkLabelUniqueness(input: {
  label?: string;
  shortLabel?: string;
  excludeId?: string;
}): Promise<string | null> {
  if (input.label) {
    const dupLabel = await prisma.catalogCategory.findFirst({
      where: {
        isActive: true,
        label: { equals: input.label, mode: "insensitive" },
        ...(input.excludeId ? { NOT: { id: input.excludeId } } : {}),
      },
      select: { id: true, verticalId: true },
    });
    if (dupLabel) {
      return `Category label "${input.label}" is already used by "${dupLabel.id}" (${dupLabel.verticalId}).`;
    }
  }
  if (input.shortLabel) {
    const dupShort = await prisma.catalogCategory.findFirst({
      where: {
        isActive: true,
        shortLabel: { equals: input.shortLabel, mode: "insensitive" },
        ...(input.excludeId ? { NOT: { id: input.excludeId } } : {}),
      },
      select: { id: true, verticalId: true },
    });
    if (dupShort) {
      return `Short label "${input.shortLabel}" is already used by "${dupShort.id}" (${dupShort.verticalId}). Choose a distinct label so pills stay unambiguous under All Marketplace.`;
    }
  }
  return null;
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!user.isAdmin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const rl = await checkRateLimit(`admin-cfg:${user.id}`, 60, 60);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Admin rate limit reached" }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = createCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid category payload" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const vertical = await prisma.marketplaceVertical.findUnique({ where: { id: d.verticalId } });
  if (!vertical) {
    return NextResponse.json({ error: "Vertical not found" }, { status: 404 });
  }

  const existing = await prisma.catalogCategory.findUnique({ where: { id: d.id } });
  if (existing) {
    return NextResponse.json({ error: "Category ID already exists" }, { status: 409 });
  }

  const dupErr = await checkLabelUniqueness({ label: d.label, shortLabel: d.shortLabel });
  if (dupErr) {
    return NextResponse.json({ error: dupErr }, { status: 409 });
  }

  const created = await prisma.catalogCategory.create({
    data: {
      id: d.id,
      slug: d.id,
      verticalId: d.verticalId,
      label: d.label,
      shortLabel: d.shortLabel,
      description: d.description,
      iconKey: d.iconKey,
      sortOrder: d.sortOrder,
      isActive: true,
      isEnabled: true,
      rolloutStage: d.rolloutStage,
      supportsCatalog: d.supportsCatalog,
      formConfigJson: {} as Prisma.InputJsonValue,
    },
  });

  await prisma.configAuditLog.create({
    data: {
      actorUserId: user.id,
      entityType: "CatalogCategory",
      entityId: created.id,
      action: "CREATE",
      afterJson: d as Prisma.InputJsonValue,
    },
  });

  invalidateMarketplaceConfigCache();
  return NextResponse.json({ category: created }, { status: 201 });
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
  const parsed = patchCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid category update" },
      { status: 400 }
    );
  }

  const { id, ...updates } = parsed.data;
  const existing = await prisma.catalogCategory.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }

  const dupErr = await checkLabelUniqueness({
    label: updates.label,
    shortLabel: updates.shortLabel,
    excludeId: id,
  });
  if (dupErr) {
    return NextResponse.json({ error: dupErr }, { status: 409 });
  }

  const updated = await prisma.catalogCategory.update({
    where: { id },
    data: updates,
  });

  await prisma.configAuditLog.create({
    data: {
      actorUserId: user.id,
      entityType: "CatalogCategory",
      entityId: id,
      action: "UPDATE",
      beforeJson: {
        label: existing.label,
        shortLabel: existing.shortLabel,
        isEnabled: existing.isEnabled,
        rolloutStage: existing.rolloutStage,
        supportsCatalog: existing.supportsCatalog,
        sortOrder: existing.sortOrder,
      } as Prisma.InputJsonValue,
      afterJson: updates as Prisma.InputJsonValue,
    },
  });

  invalidateMarketplaceConfigCache();
  return NextResponse.json({ category: updated });
}
