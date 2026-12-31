export interface PriceAdjustment {
  label: string;
  deltaPct: number;
}

export interface RealisticPriceSuggestion {
  low: number;
  mid: number;
  high: number;
  source: "MODEL_BENCHMARK" | "CATEGORY_ESTIMATE" | "MARKET_COMPS";
  matchedModel?: string;
  verdict?: "SUSPICIOUSLY_LOW" | "FAIR" | "ABOVE_MARKET";
  verdictMessage?: string;
  breakdown: PriceAdjustment[];
}

// Curated India pre-owned resale baselines (fair mid-point in INR for clean 2024 unit w/ bill)
const MODEL_BENCHMARKS: Array<{ match: RegExp; name: string; baseMid: number; baseYear: number }> = [
  { match: /iphone\s*15\s*pro\s*max/i, name: "iPhone 15 Pro Max", baseMid: 98000, baseYear: 2024 },
  { match: /iphone\s*15\s*pro/i, name: "iPhone 15 Pro", baseMid: 84000, baseYear: 2024 },
  { match: /iphone\s*15/i, name: "iPhone 15", baseMid: 52000, baseYear: 2024 },
  { match: /iphone\s*14\s*pro/i, name: "iPhone 14 Pro", baseMid: 65000, baseYear: 2023 },
  { match: /iphone\s*14/i, name: "iPhone 14", baseMid: 39500, baseYear: 2023 },
  { match: /iphone\s*13/i, name: "iPhone 13", baseMid: 31500, baseYear: 2022 },
  { match: /s24\s*ultra/i, name: "Galaxy S24 Ultra", baseMid: 80000, baseYear: 2024 },
  { match: /s23\s*ultra/i, name: "Galaxy S23 Ultra", baseMid: 56000, baseYear: 2023 },
  { match: /oneplus\s*12/i, name: "OnePlus 12", baseMid: 49500, baseYear: 2024 },
  { match: /macbook\s*air.*m3/i, name: "MacBook Air M3", baseMid: 82000, baseYear: 2024 },
  { match: /macbook\s*air.*m2/i, name: "MacBook Air M2", baseMid: 66000, baseYear: 2024 },
  { match: /macbook\s*air.*m1/i, name: "MacBook Air M1", baseMid: 44000, baseYear: 2022 },
  { match: /thinkpad\s*x1/i, name: "ThinkPad X1 Carbon", baseMid: 62000, baseYear: 2023 },
  { match: /ipad\s*air.*m2/i, name: "iPad Air M2", baseMid: 45000, baseYear: 2025 },
  { match: /rtx\s*4080/i, name: "RTX 4080", baseMid: 78000, baseYear: 2024 },
  { match: /rtx\s*4070/i, name: "RTX 4070 12GB", baseMid: 41500, baseYear: 2024 },
  { match: /rtx\s*4060/i, name: "RTX 4060", baseMid: 22500, baseYear: 2024 },
  { match: /u2723qe|ultrasharp/i, name: "Dell UltraSharp U2723QE", baseMid: 36500, baseYear: 2024 },
  { match: /wh-?1000xm5|xm5/i, name: "Sony WH-1000XM5", baseMid: 18500, baseYear: 2024 },
  { match: /watch\s*ultra\s*2/i, name: "Apple Watch Ultra 2", baseMid: 58500, baseYear: 2024 },
  { match: /x-?t30\s*ii/i, name: "Fujifilm X-T30 II", baseMid: 70000, baseYear: 2023 },
  { match: /eos\s*r10/i, name: "Canon EOS R10", baseMid: 54000, baseYear: 2023 },
  { match: /ps5|playstation\s*5/i, name: "PlayStation 5 Disc", baseMid: 38000, baseYear: 2023 },
  { match: /steam\s*deck\s*oled/i, name: "Steam Deck OLED", baseMid: 48000, baseYear: 2024 },
];

const CATEGORY_FALLBACK: Record<string, number> = {
  phones: 45000,
  laptops: 60000,
  pc: 36000,
  desktops: 28000,
  audio: 20000,
  cameras: 55000,
  gaming: 38000,
  appliances: 22000,
};

export function suggestRealisticPrice(input: {
  category: string;
  brand?: string;
  model?: string;
  purchaseYear: number;
  conditionGrade: string;
  batteryHealth?: number | null;
  billAvailable: boolean;
  boxAvailable?: boolean;
  warrantyActive: boolean;
  previousRepairs: boolean;
  askingPrice?: number;
  marketCompsMid?: number | null;
}): RealisticPriceSuggestion {
  const combined = `${input.brand || ""} ${input.model || ""}`.trim();
  const bench = MODEL_BENCHMARKS.find((b) => b.match.test(combined));
  const breakdown: PriceAdjustment[] = [];

  let base = bench ? bench.baseMid : (CATEGORY_FALLBACK[input.category] ?? 35000);
  let source: RealisticPriceSuggestion["source"] = bench
    ? "MODEL_BENCHMARK"
    : "CATEGORY_ESTIMATE";

  if (input.marketCompsMid && input.marketCompsMid > 1000) {
    base = Math.round((base * 0.55 + input.marketCompsMid * 0.45) / 500) * 500;
    source = "MARKET_COMPS";
  }

  let mult = 1;
  const refYear = bench ? bench.baseYear : new Date().getFullYear();
  const yearDiff = refYear - input.purchaseYear;
  if (yearDiff > 0) {
    const dep = Math.min(0.45, yearDiff * 0.11);
    mult *= 1 - dep;
    breakdown.push({ label: `Age (${input.purchaseYear})`, deltaPct: -Math.round(dep * 100) });
  } else if (yearDiff < 0) {
    const boost = Math.min(0.18, Math.abs(yearDiff) * 0.08);
    mult *= 1 + boost;
    breakdown.push({ label: `Newer (${input.purchaseYear})`, deltaPct: Math.round(boost * 100) });
  }

  if (input.conditionGrade === "Like New") {
    mult *= 1.04;
    breakdown.push({ label: "Like New condition", deltaPct: 4 });
  } else if (input.conditionGrade === "Good") {
    mult *= 0.96;
    breakdown.push({ label: "Good condition", deltaPct: -4 });
  } else if (input.conditionGrade === "Fair") {
    mult *= 0.84;
    breakdown.push({ label: "Fair condition", deltaPct: -16 });
  }

  if (typeof input.batteryHealth === "number") {
    if (input.batteryHealth >= 93) {
      mult *= 1.03;
      breakdown.push({ label: `${input.batteryHealth}% battery`, deltaPct: 3 });
    } else if (input.batteryHealth < 84) {
      mult *= 0.93;
      breakdown.push({ label: `${input.batteryHealth}% battery`, deltaPct: -7 });
    }
  }

  if (input.billAvailable) {
    mult *= 1.04;
    breakdown.push({ label: "GST bill included", deltaPct: 4 });
  } else {
    mult *= 0.92;
    breakdown.push({ label: "No retail bill", deltaPct: -8 });
  }

  if (input.warrantyActive) {
    mult *= 1.05;
    breakdown.push({ label: "Active warranty", deltaPct: 5 });
  }

  if (input.previousRepairs) {
    mult *= 0.9;
    breakdown.push({ label: "Disclosed repair", deltaPct: -10 });
  }

  const mid = Math.max(3000, Math.round((base * mult) / 500) * 500);
  const low = Math.max(2000, Math.round((mid * 0.9) / 500) * 500);
  const high = Math.max(low + 1000, Math.round((mid * 1.1) / 500) * 500);

  let verdict: RealisticPriceSuggestion["verdict"];
  let verdictMessage: string | undefined;

  if (input.askingPrice && input.askingPrice > 0) {
    if (input.askingPrice < low * 0.72) {
      verdict = "SUSPICIOUSLY_LOW";
      verdictMessage =
        "Unusually low price — flagged as potential scam/bait. Confirm this matches the real device condition.";
    } else if (input.askingPrice > high * 1.15) {
      verdict = "ABOVE_MARKET";
      verdictMessage =
        "Above typical resale value. Realistic pricing gets ~3× more genuine offers.";
    } else {
      verdict = "FAIR";
      verdictMessage = "Realistic price within the estimated Indian resale range.";
    }
  }

  return {
    low,
    mid,
    high,
    source,
    matchedModel: bench?.name,
    verdict,
    verdictMessage,
    breakdown,
  };
}
