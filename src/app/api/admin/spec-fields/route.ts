import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { invalidateMarketplaceConfigCache } from "@/lib/marketplaceConfig";

export const dynamic = "force-dynamic";

const createSpecSchema = z.object({
  verticalId: z.string().trim().min(2).max(50).nullable().optional(),
  categoryId: z.string().trim().min(2).max(60).nullable().optional(),
  fieldKey: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[a-zA-Z][a-zA-Z0-9_]*$/, "fieldKey must be camelCase / alphanumeric")
    .refine(
      (k) => !["__proto__", "constructor", "prototype"].includes(k),
      "Reserved fieldKey"
    ),
  label: z.string().trim().min(2).max(80),
  placeholder: z.string().trim().max(120).optional().default(""),
  fieldType: z.enum(["text", "number", "select", "multiselect", "boolean", "year"]),
  options: z.array(z.string().trim().min(1).max(80)).max(60).optional().default([]),
  unit: z.string().trim().max(20).optional().default(""),
  required: z.boolean().optional().default(false),
  isFilterable: z.boolean().optional().default(false),
  filterType: z.enum(["exact", "min", "max", "range"]).optional().default("exact"),
  showOnCard: z.boolean().optional().default(false),
  cardOrder: z.coerce.number().int().min(0).max(20).optional().default(0),
  specGroup: z.string().trim().max(30).optional().default("core"),
  isSensitive: z.boolean().optional().default(false),
  allowOther: z.boolean().optional().default(false),
  sortOrder: z.coerce.number().int().min(0).max(200).optional().default(20),
});

const patchSpecSchema = z.object({
  id: z.string().min(2).max(80),
  label: z.string().trim().min(2).max(80).optional(),
  required: z.boolean().optional(),
  isFilterable: z.boolean().optional(),
  showOnCard: z.boolean().optional(),
  isActive: z.boolean().optional(),
  isSensitive: z.boolean().optional(),
  allowOther: z.boolean().optional(),
  options: z.array(z.string().trim().min(1).max(80)).max(60).optional(),
  sortOrder: z.coerce.number().int().min(0).max(200).optional(),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!user.isAdmin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const rl = await checkRateLimit(`admin-cfg:${user.id}`, 60, 60);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Admin rate limit reached" }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = createSpecSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid spec field payload" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  if (!d.verticalId && !d.categoryId) {
    return NextResponse.json(
      { error: "Specify either verticalId or categoryId" },
      { status: 400 }
    );
  }
  if (d.verticalId) {
    const vExists = await prisma.marketplaceVertical.findUnique({
      where: { id: d.verticalId },
      select: { id: true },
    });
    if (!vExists) {
      return NextResponse.json({ error: "Referenced vertical not found" }, { status: 404 });
    }
  }
  if (d.categoryId) {
    const cExists = await prisma.catalogCategory.findUnique({
      where: { id: d.categoryId },
      select: { id: true },
    });
    if (!cExists) {
      return NextResponse.json({ error: "Referenced category not found" }, { status: 404 });
    }
  }
  if (d.fieldType === "select" && d.options.length === 0) {
    return NextResponse.json(
      { error: "Select fields must include at least one option." },
      { status: 400 }
    );
  }

  const created = await prisma.categorySpecField.create({
    data: {
      verticalId: d.verticalId ?? null,
      categoryId: d.categoryId ?? null,
      fieldKey: d.fieldKey,
      label: d.label,
      placeholder: d.placeholder,
      fieldType: d.fieldType,
      optionsJson: d.options as Prisma.InputJsonValue,
      unit: d.unit,
      required: d.required,
      isFilterable: d.isFilterable,
      filterType: d.filterType,
      showOnCard: d.showOnCard,
      cardOrder: d.cardOrder,
      specGroup: d.specGroup,
      validationJson: {} as Prisma.InputJsonValue,
      isSensitive: d.isSensitive,
      allowOther: d.allowOther,
      sortOrder: d.sortOrder,
      isActive: true,
    },
  });

  await prisma.configAuditLog.create({
    data: {
      actorUserId: user.id,
      entityType: "CategorySpecField",
      entityId: created.id,
      action: "CREATE",
      afterJson: d as Prisma.InputJsonValue,
    },
  });

  invalidateMarketplaceConfigCache();
  return NextResponse.json({ specField: created }, { status: 201 });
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
  const parsed = patchSpecSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid spec field update" },
      { status: 400 }
    );
  }

  const { id, options, ...rest } = parsed.data;
  const existing = await prisma.categorySpecField.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Spec field not found" }, { status: 404 });
  }

  const updated = await prisma.categorySpecField.update({
    where: { id },
    data: {
      ...rest,
      ...(options !== undefined ? { optionsJson: options as Prisma.InputJsonValue } : {}),
    },
  });

  await prisma.configAuditLog.create({
    data: {
      actorUserId: user.id,
      entityType: "CategorySpecField",
      entityId: id,
      action: "UPDATE",
      beforeJson: {
        label: existing.label,
        required: existing.required,
        isActive: existing.isActive,
        isFilterable: existing.isFilterable,
      } as Prisma.InputJsonValue,
      afterJson: parsed.data as Prisma.InputJsonValue,
    },
  });

  invalidateMarketplaceConfigCache();
  return NextResponse.json({ specField: updated });
}
