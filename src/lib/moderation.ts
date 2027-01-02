export const MAX_ACTIVE_LISTINGS_PER_USER = 3;
export const MAX_POSTS_PER_24H = 5;
export const BUMP_COOLDOWN_DAYS = 7;

interface PatternRule {
  pattern: RegExp;
  reason: string;
  weight?: number;
}

const DEALER_PATTERNS: PatternRule[] = [
  { pattern: /\b(wholesale|bulk\s*(stock|qty|quantity|order)|reseller|dealer)\b/i, reason: "Wholesale / dealer keyword", weight: 40 },
  { pattern: /\b(all\s*models?\s*available|multiple\s*(pieces?|units?)|stock\s*available)\b/i, reason: "Multi-unit inventory phrase", weight: 40 },
  { pattern: /\b(visit\s*our\s*(shop|store|showroom)|our\s*showroom|retail\s*shop)\b/i, reason: "Commercial shop/showroom reference", weight: 40 },
  { pattern: /\b(emi\s*available|card\s*swipe|0%\s*emi|credit\s*card\s*emi)\b/i, reason: "Dealer financing / card swipe language", weight: 35 },
  { pattern: /\b(we\s*deal\s*in|buy\s*&\s*sell|exchange\s*available|gst\s*bill\s*on\s*your\s*name)\b/i, reason: "Commercial trading language", weight: 35 },
  { pattern: /\b(seal\s*pack\s*qty|fresh\s*stock|boxed\s*pieces)\b/i, reason: "Bulk sealed-stock phrase", weight: 35 },
];

const VEHICLE_DEALER_PATTERNS: PatternRule[] = [
  { pattern: /\b(car\s*bazar|auto\s*consultants?|pre-?owned\s*showroom|multi-?brand\s*used)\b/i, reason: "Commercial vehicle dealer phrase", weight: 45 },
  { pattern: /\b(loan\s*facility|zero\s*down\s*payment|exchange\s*bonus|finance\s*available)\b/i, reason: "Vehicle dealer financing language", weight: 35 },
  { pattern: /\b(without\s*(rc|papers?|documents?)|skip\s*rc\s*transfer|meter\s*back|stolen)\b/i, reason: "Prohibited vehicle ownership / paper phrase", weight: 80 },
];

const PROPERTY_BROKER_PATTERNS: PatternRule[] = [
  { pattern: /\b(1\s*month\s*brokerage|brokerage\s*applicable|channel\s*partner|real\s*estate\s*agent|property\s*dealer)\b/i, reason: "Property broker / agency language", weight: 45 },
  { pattern: /\b(multiple\s*(flats?|units?|options?)\s*available|all\s*inventory\s*available)\b/i, reason: "Broker multi-unit inventory phrase", weight: 40 },
  { pattern: /\b(site\s*visit\s*(fee|charge)|gate\s*pass\s*fee|pay\s*before\s*visit)\b/i, reason: "Advance site-visit / property scam phrase", weight: 80 },
];

const FURNITURE_DEALER_PATTERNS: PatternRule[] = [
  { pattern: /\b(factory\s*outlet|godown\s*clearance|wholesale\s*furniture|custom\s*bulk\s*order)\b/i, reason: "Commercial furniture showroom/wholesale phrase", weight: 40 },
  { pattern: /\b(porter\s*advance|tempo\s*advance|mover\s*booking\s*fee)\b/i, reason: "Advance moving-company scam phrase", weight: 80 },
];

const SPAM_PATTERNS: PatternRule[] = [
  { pattern: /(?:\+?91[\s-]?)?[6-9]\d{9}/, reason: "Phone number embedded in listing text (use in-app chat)" },
  { pattern: /\b(whatsapp|telegram|insta(gram)?\s*dm|dm\s*for\s*price|call\s*fast)\b/i, reason: "Off-platform contact / spam bait" },
  { pattern: /(qr\s*code|advance\s*token|booking\s*amount|courier\s*boy|pay\s*first)/i, reason: "Advance-payment / QR scam phrase" },
  { pattern: /(https?:\/\/|www\.|bit\.ly|t\.me)/i, reason: "External promotional link" },
  { pattern: /(.)\1{5,}/, reason: "Excessive repeated characters (spam formatting)" },
];

export interface ModerationScanResult {
  dealerScore: number;
  dealerReasons: string[];
  spamFlags: string[];
  hardReject: boolean;
  shouldHoldForReview: boolean;
  summaryNote: string;
}

export function scanListingForSpamAndDealer(input: {
  title: string;
  description: string;
  defectsNote?: string;
  priceVerdict?: string;
  verticalId?: string;
}): ModerationScanResult {
  const haystack = `${input.title}\n${input.description}\n${input.defectsNote || ""}`;
  const vertical = input.verticalId || "electronics";

  const rules: PatternRule[] = [...DEALER_PATTERNS];
  if (vertical === "vehicles") rules.push(...VEHICLE_DEALER_PATTERNS);
  if (vertical === "properties") rules.push(...PROPERTY_BROKER_PATTERNS);
  if (vertical === "furniture-home") rules.push(...FURNITURE_DEALER_PATTERNS);

  let dealerScore = 0;
  const dealerReasons: string[] = [];
  for (const rule of rules) {
    if (rule.pattern.test(haystack)) {
      dealerScore += rule.weight ?? 35;
      dealerReasons.push(rule.reason);
    }
  }

  const spamFlags: string[] = [];
  for (const rule of SPAM_PATTERNS) {
    if (rule.pattern.test(haystack)) {
      spamFlags.push(rule.reason);
    }
  }

  // Strong dealer/prohibited signal or external QR scam bait gets hard-blocked
  const hardReject =
    dealerScore >= 70 ||
    spamFlags.some(
      (f) => f.includes("QR scam") || f.includes("External promotional link")
    );

  const holdForPrice = input.priceVerdict === "SUSPICIOUSLY_LOW";
  const shouldHoldForReview =
    !hardReject && (dealerScore >= 35 || spamFlags.length > 0 || holdForPrice);

  const notes: string[] = [];
  if (dealerReasons.length) notes.push(`Dealer/Policy check: ${dealerReasons.join("; ")}`);
  if (spamFlags.length) notes.push(`Spam check: ${spamFlags.join("; ")}`);
  if (holdForPrice) notes.push("Unusually low price — manual review required");

  return {
    dealerScore,
    dealerReasons,
    spamFlags,
    hardReject,
    shouldHoldForReview,
    summaryNote: notes.join(" | "),
  };
}
