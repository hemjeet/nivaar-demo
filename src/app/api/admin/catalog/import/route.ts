import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { prisma } from "@/lib/db";
import { bulkImportCatalog } from "@/lib/catalogUtils";

const variantSchema = z.object({
  label: z.string().trim().max(120).optional(),
  storage: z.string().trim().max(80).optional(),
  ram: z.string().trim().max(60).optional(),
  colors: z.array(z.string().trim().max(50)).max(30).optional(),
  specs: z.record(z.string(), z.string()).optional(),
});

const bulkSchema = z.object({
  categories: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(40),
        slug: z.string().trim().max(40).optional(),
        label: z.string().trim().min(1).max(80),
        shortLabel: z.string().trim().min(1).max(40),
        description: z.string().trim().max(200).optional(),
        sortOrder: z.number().int().optional(),
      })
    )
    .optional(),
  deviceTypes: z
    .array(
      z.object({
        categoryId: z.string().trim().min(1).max(40),
        slug: z.string().trim().max(60).optional(),
        label: z.string().trim().min(1).max(80),
        specKey: z.string().trim().max(40).optional(),
        hasScreen: z.boolean().optional(),
        hasBattery: z.boolean().optional(),
        sortOrder: z.number().int().optional(),
      })
    )
    .optional(),
  brandsByDeviceType: z
    .array(
      z.object({
        categoryId: z.string().trim().min(1),
        deviceType: z.string().trim().min(1),
        brands: z.array(
          z.union([
            z.string().trim().min(1).max(80),
            z.object({
              name: z.string().trim().min(1).max(80),
              isRegional: z.boolean().optional(),
            }),
          ])
        ),
      })
    )
    .optional(),
  models: z
    .array(
      z.object({
        categoryId: z.string().trim().min(1).max(40),
        deviceType: z.string().trim().min(1).max(80),
        brand: z.string().trim().min(1).max(80),
        isRegional: z.boolean().optional(),
        model: z.string().trim().min(1).max(120),
        defaultSpecs: z.record(z.string(), z.string()).optional(),
        variants: z.array(variantSchema).max(40).optional(),
      })
    )
    .max(500)
    .optional(),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!user.isAdmin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const rl = await checkRateLimit(`admin-import:${user.id}`, 10, 300);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Catalog import rate limit reached" }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = bulkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Catalog import validation failed" },
      { status: 400 }
    );
  }

  try {
    const summary = await bulkImportCatalog(prisma, parsed.data);
    return NextResponse.json({ ok: true, summary }, { status: 201 });
  } catch (err) {
    console.error("Bulk catalog import error:", err instanceof Error ? err.name : "unknown");
    return NextResponse.json(
      { error: "Bulk import failed — check categoryId and deviceType references." },
      { status: 500 }
    );
  }
}
