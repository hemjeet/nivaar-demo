import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { prisma } from "@/lib/db";
import { normalizeCatalogKey } from "@/lib/catalogUtils";

const reviewSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED", "MERGED"]),
  reviewNote: z.string().trim().max(300).optional().default(""),
  existingBrandId: z.string().trim().optional(),
  canonicalBrandName: z.string().trim().max(80).optional(),
  canonicalModelName: z.string().trim().max(120).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!user.isAdmin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const rl = await checkRateLimit(`admin-cat:${user.id}`, 60, 60);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Admin rate limit reached" }, { status: 429 });
  }

  const { id } = await context.params;
  const submission = await prisma.catalogSubmission.findUnique({ where: { id } });
  if (!submission) {
    return NextResponse.json({ error: "Submission not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid review payload" },
      { status: 400 }
    );
  }

  const { decision, reviewNote, existingBrandId, canonicalBrandName, canonicalModelName } =
    parsed.data;

  if (decision === "REJECTED") {
    const updated = await prisma.catalogSubmission.update({
      where: { id },
      data: { status: "REJECTED", reviewNote, reviewedAt: new Date() },
    });
    return NextResponse.json({ submission: updated });
  }

  const finalBrandName = (canonicalBrandName || submission.brandName).trim();
  const finalModelName = (canonicalModelName || submission.modelName).trim();
  const normBrand = normalizeCatalogKey(finalBrandName);

  // Resolve brand (either merge into existingBrandId or upsert canonical brand)
  let brandId = existingBrandId || submission.brandId || null;
  if (brandId) {
    const exists = await prisma.catalogBrand.findUnique({
      where: { id: brandId },
      select: { id: true },
    });
    if (!exists) brandId = null;
  }

  if (!brandId) {
    const brand = await prisma.catalogBrand.upsert({
      where: { normalizedName: normBrand },
      update: { status: "APPROVED", isActive: true },
      create: {
        name: finalBrandName,
        normalizedName: normBrand,
        status: "APPROVED",
        isActive: true,
      },
      select: { id: true },
    });
    brandId = brand.id;
  }

  await prisma.catalogBrandCategory.upsert({
    where: {
      brandId_deviceTypeId: { brandId, deviceTypeId: submission.deviceTypeId },
    },
    update: {},
    create: { brandId, deviceTypeId: submission.deviceTypeId },
  });

  let modelId: string | null = null;
  let variantId: string | null = null;
  if (finalModelName) {
    const normModel = normalizeCatalogKey(finalModelName);
    const model = await prisma.catalogModel.upsert({
      where: {
        deviceTypeId_brandId_normalizedName: {
          deviceTypeId: submission.deviceTypeId,
          brandId,
          normalizedName: normModel,
        },
      },
      update: { status: "APPROVED", isActive: true },
      create: {
        deviceTypeId: submission.deviceTypeId,
        brandId,
        name: finalModelName,
        normalizedName: normModel,
        status: "APPROVED",
        defaultSpecsJson: "{}",
        isActive: true,
      },
      select: { id: true },
    });
    modelId = model.id;

    if (submission.storage || submission.ram || submission.color) {
      const label =
        [submission.storage, submission.ram].filter(Boolean).join(" / ") || "Standard";
      const existingVars = await prisma.catalogVariant.findMany({
        where: { modelId: model.id },
        select: { id: true, label: true },
      });
      const matched = existingVars.find((v) => v.label.toLowerCase() === label.toLowerCase());
      if (matched) {
        variantId = matched.id;
      } else {
        const createdVar = await prisma.catalogVariant.create({
          data: {
            modelId: model.id,
            label,
            storage: submission.storage,
            ram: submission.ram,
            colorsJson: JSON.stringify(submission.color ? [submission.color] : []),
            specsJson: "{}",
            isActive: true,
          },
          select: { id: true },
        });
        variantId = createdVar.id;
      }
    }
  }

  // Link originating listing cleanly to the newly approved/merged master record
  if (submission.listingId) {
    await prisma.listing
      .update({
        where: { id: submission.listingId },
        data: {
          catalogBrandId: brandId,
          ...(modelId ? { catalogModelId: modelId } : {}),
          ...(variantId ? { catalogVariantId: variantId } : {}),
          customEntry: false,
        },
      })
      .catch(() => {});
  }

  const updated = await prisma.catalogSubmission.update({
    where: { id },
    data: {
      status: decision,
      brandId,
      reviewNote,
      reviewedAt: new Date(),
    },
  });

  return NextResponse.json({ submission: updated, brandId, modelId, variantId });
}
