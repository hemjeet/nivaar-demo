import { INDIA_CITY_ALIASES, INDIA_CITY_RECORDS } from "./indiaCities";

export const INDIA_CITIES: string[] = Array.from(
  new Set(INDIA_CITY_RECORDS.map((c) => c.name))
).sort((a, b) => a.localeCompare(b));

export const NCR_CITIES = INDIA_CITIES;
export type IndiaCity = string;

const CITY_ALIASES: Record<string, string> = INDIA_CITY_ALIASES;

/**
 * Normalizes reverse-geocoded or IP-detected Indian city names
 * to match Nivaar's curated city list when possible.
 */
export function normalizeDetectedCity(raw?: string | null): string {
  if (!raw) return "";
  const clean = decodeURIComponent(raw).trim();
  if (!clean) return "";
  const lower = clean.toLowerCase();
  if (CITY_ALIASES[lower]) return CITY_ALIASES[lower];
  const exact = INDIA_CITIES.find((c) => c.toLowerCase() === lower);
  if (exact) return exact;
  return clean;
}

export const CATEGORIES = [
  { id: "phones", label: "Smartphones & Tablets", shortLabel: "Phones", bg: "#EAF8F4" },
  { id: "laptops", label: "Laptops & MacBooks", shortLabel: "Laptops", bg: "#EEF2FF" },
  { id: "pc", label: "PC Parts & Monitors", shortLabel: "PC Parts", bg: "#FEF3C7" },
  { id: "desktops", label: "PC / Desktops & Accessories", shortLabel: "Desktops", bg: "#F1F5F9" },
  { id: "audio", label: "Audio & Wearables", shortLabel: "Audio", bg: "#FCE7F3" },
  { id: "cameras", label: "Cameras & Lenses", shortLabel: "Cameras", bg: "#E0F2FE" },
  { id: "gaming", label: "Gaming Consoles", shortLabel: "Gaming", bg: "#EDE9FE" },
  { id: "appliances", label: "TV, Fridge & Appliances", shortLabel: "Appliances", bg: "#DCFCE7" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const CATEGORY_LABEL_MAP: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.label])
);

export const CATEGORY_SHORT_MAP: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.shortLabel])
);

export const MEETUP_ZONES: Record<string, string[]> = {
  Delhi: [
    "Connaught Place (Block B)",
    "Select Citywalk, Saket",
    "Pacific Mall, Subhash Nagar",
    "Nehru Place Metro Gate 1",
    "Hauz Khas Metro Concourse",
  ],
  Gurugram: [
    "DLF Cyber Hub Atrium",
    "Ambience Mall Food Court",
    "MG Road Metro Gate 3",
    "HUDA City Centre Plaza",
    "Galleria Market, DLF Phase 4",
  ],
  Noida: [
    "Sector 18 Metro Gate 2",
    "DLF Mall of India, Sec 18",
    "Botanical Garden Metro Hub",
    "Logix City Centre, Sec 32",
  ],
  "Greater Noida": [
    "Pari Chowk Metro Concourse",
    "Grand Venice Mall Atrium",
    "Alpha 1 Metro Gate 1",
    "Gaur City Mall, Noida Ext",
  ],
  Faridabad: [
    "Crown Interiorz Mall, Sec 35",
    "EF3 Mall, Sector 20A",
    "Bata Chowk Metro Gate 2",
    "World Street, Sector 79",
  ],
  Ghaziabad: [
    "Shipra Mall, Indirapuram",
    "Vaishali Metro Station Plaza",
    "Pacific Mall, Kaushambi",
    "Gaur Central Mall, RDC",
  ],
  Mumbai: [
    "BKC / Jio World Drive Plaza",
    "Phoenix Marketcity, Kurla",
    "Infinity Mall, Malad",
    "R City Mall, Ghatkopar",
    "Andheri Metro Concourse",
  ],
  Thane: [
    "Viviana Mall Atrium",
    "Korum Mall Plaza",
    "Thane Railway Station (West) Plaza",
  ],
  "Navi Mumbai": [
    "Inorbit Mall, Vashi",
    "Seawoods Grand Central Mall",
    "Nexus Mall, Nerul",
  ],
  Pune: [
    "Phoenix Marketcity, Viman Nagar",
    "Pavillion Mall, SB Road",
    "Seasons Mall, Magarpatta",
    "Westend Mall, Aundh",
  ],
  Bengaluru: [
    "Orion Mall, Malleshwaram",
    "Phoenix Marketcity, Whitefield",
    "Indiranagar Metro Plaza",
    "UB City Courtyard",
    "Forum South, Konanakunte",
  ],
  Hyderabad: [
    "Inorbit Mall, Madhapur",
    "GVK One Mall, Banjara Hills",
    "Hitec City Metro Plaza",
    "Sarath City Capital Mall",
  ],
  Chennai: [
    "Express Avenue Mall",
    "Phoenix Marketcity, Velachery",
    "VR Chennai, Anna Nagar",
    "Guindy Metro Plaza",
  ],
  Kolkata: [
    "South City Mall Atrium",
    "Quest Mall, Park Circus",
    "City Centre, Salt Lake",
    "Park Street Metro Concourse",
  ],
  Ahmedabad: [
    "AlphaOne / Ahmedabad One Mall",
    "Palladium Mall, Thaltej",
    "SG Highway Public Plaza",
  ],
  Jaipur: [
    "World Trade Park (WTP), Malviya Nagar",
    "GT Central Mall",
    "Vaishali Nagar Main Plaza",
  ],
  Chandigarh: [
    "Elante Mall Atrium",
    "Sector 17 Plaza",
    "Bestech Square, Mohali",
  ],
  Lucknow: [
    "Phoenix Palassio, Gomti Nagar",
    "Lulu Mall Atrium",
    "Hazratganj Metro Plaza",
  ],
  Indore: [
    "Treasure Island Mall, MG Road",
    "Phoenix Citadel Mall",
    "C21 Mall, Vijay Nagar",
  ],
  Kochi: [
    "Lulu Mall, Edappally",
    "Centre Square Mall, MG Road",
    "Edappally Metro Concourse",
  ],
};

export const DEFAULT_MEETUP_ZONES = [
  "Nearest Metro / Railway Station (CCTV area)",
  "Popular Shopping Mall Atrium / Food Court",
  "Busy Café or Commercial Market Plaza",
  "Public Civic / Police Assistance Point",
];

export function getMeetupZonesForCity(city: string): string[] {
  const key = normalizeDetectedCity(city);
  return MEETUP_ZONES[key] || DEFAULT_MEETUP_ZONES;
}

export const CONDITION_GRADES = ["Like New", "Good", "Fair"] as const;

const CATEGORY_SEARCH_SYNONYMS: Record<string, string[]> = {
  phones: [
    "phone",
    "phones",
    "mobile",
    "mobiles",
    "smartphone",
    "smartphones",
    "tablet",
    "tablets",
  ],
  laptops: [
    "laptop",
    "laptops",
    "notebook",
    "ultrabook",
    "chromebook",
    "computer",
  ],
  pc: [
    "pc",
    "gpu",
    "graphics",
    "monitor",
    "monitors",
    "peripheral",
    "peripherals",
    "component",
    "components",
  ],
  desktops: [
    "desktop",
    "desktops",
    "workstation",
    "imac",
    "tower",
    "cpu",
    "keyboard",
    "mouse",
    "webcam",
    "printer",
    "scanner",
    "router",
    "wifi",
    "ups",
    "dock",
    "hub",
    "charger",
    "adapter",
    "cable",
    "accessory",
    "accessories",
  ],
  appliances: [
    "tv",
    "television",
    "fridge",
    "refrigerator",
    "washing",
    "washer",
    "dryer",
    "ac",
    "microwave",
    "oven",
    "purifier",
    "ro",
    "geyser",
    "heater",
    "cooler",
    "inverter",
    "vacuum",
    "appliance",
    "appliances",
  ],
  audio: [
    "audio",
    "headphone",
    "headphones",
    "earphone",
    "earphones",
    "earbud",
    "earbuds",
    "speaker",
    "smartwatch",
    "watch",
    "wearable",
    "wearables",
  ],
  cameras: [
    "camera",
    "cameras",
    "lens",
    "lenses",
    "dslr",
    "mirrorless",
  ],
  gaming: [
    "gaming",
    "game",
    "games",
    "console",
    "consoles",
    "handheld",
    "controller",
  ],
};

/**
 * Matches everyday search words (e.g. "laptop", "mobile", "headphones", "gpu")
 * to Nivaar category IDs so category searches never return empty results.
 */
export function matchCategoryIdsForQuery(query: string): string[] {
  const lower = query.trim().toLowerCase();
  if (!lower) return [];
  const tokens = lower.split(/[^a-z0-9]+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const matches: string[] = [];
  for (const [catId, words] of Object.entries(CATEGORY_SEARCH_SYNONYMS)) {
    const hit =
      tokens.some((t) => t === catId || words.includes(t)) ||
      (tokens.length === 1 &&
        tokens[0].length >= 4 &&
        (catId.startsWith(tokens[0]) ||
          words.some((w) => w.startsWith(tokens[0]))));
    if (hit) matches.push(catId);
  }
  return matches;
}

export const CURRENT_TERMS_VERSION = "2027-01-mv";

export const QUICK_CHAT_MESSAGES = [
  "Is this still available?",
  "Can we schedule an in-person inspection?",
  "Are all relevant papers / invoice details available?",
  "What is your best price for a quick, direct deal?",
];

export const SCAM_REGEX =
  /(qr\s*code|scan\s*qr|advance\s*(payment|token|booking)?|pay\s*first|upi\s*pin|send\s*token|courier\s*boy|olx\s*pay|receive\s*money)/i;

export function detectScamKeyword(text: string): boolean {
  return SCAM_REGEX.test(text);
}

export function formatINR(amount: number): string {
  return "₹" + Math.round(amount).toLocaleString("en-IN");
}

export function formatINRCompact(amount: number): string {
  if (amount >= 10000000) {
    const cr = amount / 10000000;
    return `₹${cr % 1 === 0 ? cr.toFixed(0) : cr.toFixed(2).replace(/0$/, "")} Cr`;
  }
  if (amount >= 100000) {
    const lk = amount / 100000;
    return `₹${lk % 1 === 0 ? lk.toFixed(0) : lk.toFixed(2).replace(/0$/, "")} L`;
  }
  return formatINR(amount);
}

export function formatPriceWithTransaction(
  amount: number,
  transactionType?: string
): string {
  const base = amount >= 100000 ? formatINRCompact(amount) : formatINR(amount);
  if (transactionType === "RENT" || transactionType === "LEASE" || transactionType === "PG") {
    return `${base}/mo`;
  }
  return base;
}

export function timeAgo(iso: string | Date): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  const m = Math.floor(diffSec / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  const mo = Math.floor(d / 30);
  return `${mo}mo ago`;
}

export type FreshnessTier = "flash" | "today" | "standard";

/**
 * Computes listing freshness strictly from `createdAt` so 7-day bumps
 * cannot fake a "Just dropped" lightning highlight.
 */
export function getListingFreshness(
  createdAt: string | Date,
  bumpedAt?: string | Date | null
): {
  tier: FreshnessTier;
  ageLabel: string;
  wasBumped: boolean;
  bumpedLabel: string;
} {
  const createdMs = new Date(createdAt).getTime();
  const ageMin = Math.max(0, (Date.now() - createdMs) / 60000);
  const tier: FreshnessTier =
    ageMin < 60 ? "flash" : ageMin < 24 * 60 ? "today" : "standard";

  const bumpedMs = bumpedAt ? new Date(bumpedAt).getTime() : createdMs;
  const wasBumped = bumpedMs - createdMs > 10 * 60 * 1000;

  return {
    tier,
    ageLabel: timeAgo(createdAt),
    wasBumped,
    bumpedLabel: timeAgo(bumpedAt || createdAt),
  };
}

export function formatExactTimestamp(iso: string | Date): string {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function computeFairPriceBand(input: {
  category: string;
  purchaseYear: number;
  batteryHealth?: number | null;
  billAvailable: boolean;
  warrantyActive: boolean;
  conditionGrade: string;
  previousRepairs: boolean;
}): { low: number; high: number } {
  const baseByCat: Record<string, number> = {
    phones: 52000,
    laptops: 64000,
    pc: 39000,
    audio: 24000,
    cameras: 60000,
    gaming: 42000,
  };
  const base = baseByCat[input.category] ?? 35000;
  const ageYears = Math.max(0, Math.min(6, new Date().getFullYear() - input.purchaseYear));
  const ageFactor = Math.max(0.55, 1 - ageYears * 0.12);
  const condFactor =
    input.conditionGrade === "Like New" ? 1.08 : input.conditionGrade === "Good" ? 0.96 : 0.82;
  const billFactor = input.billAvailable ? 1.06 : 0.92;
  const warrantyFactor = input.warrantyActive ? 1.06 : 1.0;
  const batteryFactor =
    typeof input.batteryHealth === "number"
      ? input.batteryHealth >= 92
        ? 1.05
        : input.batteryHealth >= 84
          ? 0.98
          : 0.9
      : 1.0;
  const repairFactor = input.previousRepairs ? 0.9 : 1.0;

  const mid =
    Math.round(
      (base * ageFactor * condFactor * billFactor * warrantyFactor * batteryFactor * repairFactor) /
        500
    ) * 500;
  return {
    low: Math.max(3000, Math.round((mid * 0.9) / 500) * 500),
    high: Math.max(5000, Math.round((mid * 1.1) / 500) * 500),
  };
}

export function safeParsePhotos(photosJson: string): string[] {
  try {
    const parsed = JSON.parse(photosJson);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === "string" && x.length > 0);
    }
    return [];
  } catch {
    return [];
  }
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
