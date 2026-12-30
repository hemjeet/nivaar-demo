export const MAX_ACTIVE_LISTINGS_PER_USER = 3;
export const MAX_POSTS_PER_24H = 3;
export const BUMP_COOLDOWN_DAYS = 7;

const DEALER_PATTERNS: Array<{ pattern: RegExp; reason: string; weight: number }> = [
  { pattern: /\b(wholesale|bulk\s*(stock|qty|quantity|order)|reseller|dealer)\b/i, reason: "Wholesale / dealer keyword", weight: 40 },
  { pattern: /\b(all\s*models?\s*available|multiple\s*(pieces?|units?)|stock\s*available)\b/i, reason: "Multi-unit inventory phrase", weight: 40 },
  { pattern: /\b(visit\s*our\s*(shop|store|showroom)|our\s*showroom|retail\s*shop)\b/i, reason: "Commercial shop/showroom reference", weight: 40 },
  { pattern: /\b(emi\s*available|card\s*swipe|0%\s*emi|credit\s*card\s*emi)\b/i, reason: "Dealer financing / card swipe language", weight: 35 },
  { pattern: /\b(we\s*deal\s*in|buy\s*&\s*sell|exchange\s*available|gst\s*bill\s*on\s*your\s*name)\b/i, reason: "Commercial trading language", weight: 35 },
  { pattern: /\b(seal\s*pack\s*qty|fresh\s*stock|boxed\s*pieces)\b/i, reason: "Bulk sealed-stock phrase", weight: 35 },
];

const SPAM_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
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
}): ModerationScanResult {
  const haystack = `${input.title}\n${input.description}\n${input.defectsNote || ""}`;

  let dealerScore = 0;
  const dealerReasons: string[] = [];
  for (const rule of DEALER_PATTERNS) {
    if (rule.pattern.test(haystack)) {
      dealerScore += rule.weight;
      dealerReasons.push(rule.reason);
    }
  }

  const spamFlags: string[] = [];
  for (const rule of SPAM_PATTERNS) {
    if (rule.pattern.test(haystack)) {
      spamFlags.push(rule.reason);
    }
  }

  // Strong dealer signal or external QR scam bait gets hard-blocked
  const hardReject =
    dealerScore >= 70 ||
    spamFlags.some((f) => f.includes("QR scam") || f.includes("External promotional link"));

  const holdForPrice = input.priceVerdict === "SUSPICIOUSLY_LOW";
  const shouldHoldForReview =
    !hardReject && (dealerScore >= 35 || spamFlags.length > 0 || holdForPrice);

  const notes: string[] = [];
  if (dealerReasons.length) notes.push(`Dealer check: ${dealerReasons.join("; ")}`);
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
