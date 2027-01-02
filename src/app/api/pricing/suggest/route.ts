import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { suggestRealisticPrice } from "@/lib/pricing";
import { loadFullMarketplaceConfig } from "@/lib/marketplaceConfig";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") || "phones";
  const brand = searchParams.get("brand") || "";
  const model = searchParams.get("model") || "";
  const purchaseYear = Number(searchParams.get("purchaseYear") || new Date().getFullYear());
  const conditionGrade = searchParams.get("conditionGrade") || "Good";
  const batRaw = searchParams.get("batteryHealth");
  const batteryHealth = batRaw ? Number(batRaw) : null;
  const billAvailable = searchParams.get("billAvailable") === "true";
  const warrantyActive = searchParams.get("warrantyActive") === "true";
  const previousRepairs = searchParams.get("previousRepairs") === "true";
  const askingRaw = searchParams.get("askingPrice");
  const askingPrice = askingRaw ? Number(askingRaw) : undefined;

  const config = await loadFullMarketplaceConfig();
  const catCfg = config.categories.find((c) => c.id === category);
  const vertCfg = catCfg
    ? config.verticals.find((v) => v.id === catCfg.verticalId)
    : config.verticals.find((v) => v.id === "electronics");

  if (vertCfg && !vertCfg.supportsPriceEstimate) {
    return NextResponse.json({ suggestion: null });
  }

  // Blend in comparable approved listings in the same vertical/category when available
  let marketCompsMid: number | null = null;
  if (brand.trim() && model.trim()) {
    const comps = await prisma.listing.findMany({
      where: {
        category,
        verticalId: vertCfg?.id || "electronics",
        approvalStatus: "APPROVED",
        brand: { contains: brand.trim(), mode: "insensitive" },
        model: { contains: model.trim().split(" ")[0], mode: "insensitive" },
      },
      select: { priceInr: true },
      take: 10,
    });
    if (comps.length >= 1) {
      marketCompsMid = Math.round(
        comps.reduce((acc, c) => acc + c.priceInr, 0) / comps.length
      );
    }
  }

  const suggestion = suggestRealisticPrice({
    category,
    brand,
    model,
    purchaseYear,
    conditionGrade,
    batteryHealth,
    billAvailable,
    warrantyActive,
    previousRepairs,
    askingPrice,
    marketCompsMid,
  });

  return NextResponse.json({ suggestion });
}
