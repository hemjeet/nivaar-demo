import rawCitiesData from "./indiaCitiesData.json";

export interface IndiaCityEntry {
  name: string;
  state: string;
  isPopular?: boolean;
}

export interface IndiaStateSummary {
  state: string;
  count: number;
}

const CITY_DATA = rawCitiesData as Record<string, string[]>;

/** Popular metros & hubs pinned for 1-tap access (all exact matches in Excel dataset). */
export const QUICK_POPULAR_CITIES: string[] = [
  "Delhi",
  "Mumbai",
  "Bengaluru",
  "Hyderabad",
  "Chennai",
  "Kolkata",
  "Pune",
  "Gurugram",
  "Noida",
  "Jaipur",
  "Lucknow",
  "Surat",
];

const POPULAR_SET = new Set(QUICK_POPULAR_CITIES.map((c) => c.toLowerCase()));

// Build flat records, state map, and reverse lookup once at module load
export const INDIA_CITY_RECORDS: IndiaCityEntry[] = [];
const STATE_CITY_MAP = new Map<string, IndiaCityEntry[]>();
const CITY_TO_STATE_MAP = new Map<string, string>();
const UNIQUE_NAME_SET = new Set<string>();

for (const [state, cities] of Object.entries(CITY_DATA)) {
  const list: IndiaCityEntry[] = [];
  for (const name of cities) {
    const entry: IndiaCityEntry = {
      name,
      state,
      isPopular:
        POPULAR_SET.has(name.toLowerCase()) &&
        // Avoid flagging tiny duplicate town names from other states as popular
        ((name === "Delhi" && state === "Delhi") ||
          (name === "Mumbai" && state === "Maharashtra") ||
          (name === "Bengaluru" && state === "Karnataka") ||
          (name === "Hyderabad" && state === "Telangana") ||
          (name === "Chennai" && state === "Tamil Nadu") ||
          (name === "Kolkata" && state === "West Bengal") ||
          (name === "Pune" && state === "Maharashtra") ||
          (name === "Gurugram" && state === "Haryana") ||
          (name === "Noida" && state === "Uttar Pradesh") ||
          (name === "Jaipur" && state === "Rajasthan") ||
          (name === "Lucknow" && state === "Uttar Pradesh") ||
          (name === "Surat" && state === "Gujarat")),
    };
    list.push(entry);
    INDIA_CITY_RECORDS.push(entry);
    const lower = name.toLowerCase();
    UNIQUE_NAME_SET.add(name);
    if (!CITY_TO_STATE_MAP.has(lower) || entry.isPopular) {
      CITY_TO_STATE_MAP.set(lower, state);
    }
  }
  STATE_CITY_MAP.set(state, list);
}

/** All 36 Indian States & Union Territories from the uploaded Excel, sorted A–Z. */
export const INDIA_STATES: IndiaStateSummary[] = Array.from(STATE_CITY_MAP.entries())
  .map(([state, cities]) => ({ state, count: cities.length }))
  .sort((a, b) => a.state.localeCompare(b.state));

/** Everyday alternate spellings mapped to the exact Excel city names. */
export const INDIA_CITY_ALIASES: Record<string, string> = {
  bangalore: "Bengaluru",
  bengalooru: "Bengaluru",
  gurgaon: "Gurugram",
  "delhi ncr": "Delhi",
  ncr: "Delhi",
  bombay: "Mumbai",
  calcutta: "Kolkata",
  madras: "Chennai",
  cochin: "Kochi",
  mysore: "Mysuru",
  baroda: "Vadodara",
  vizag: "Visakhapatnam",
  trivandrum: "Thiruvananthapuram",
  calicut: "Kozhikode",
  trichy: "Tiruchirappalli",
  pondicherry: "Puducherry",
  pondy: "Puducherry",
  mangalore: "Mangaluru",
  hubli: "Hubballi-Dharwad",
  dharwad: "Hubballi-Dharwad",
  "hubli-dharwad": "Hubballi-Dharwad",
  belgaum: "Belagavi",
  bellary: "Bellary",
  gulbarga: "Kalaburagi",
  bijapur: "Bijapur",
  vijayapura: "Vijayapura",
  shimoga: "Shimoga",
  shivamogga: "Shimoga",
  tumkur: "Tumakuru",
  hospet: "Hospet",
  hosapete: "Hospet",
  chikkamagaluru: "Chikmagalur",
  allahabad: "Prayagraj",
  banaras: "Varanasi",
  benares: "Varanasi",
  aurangabad: "Chhatrapati Sambhajinagar",
  "sambhaji nagar": "Chhatrapati Sambhajinagar",
  osmanabad: "Dharashiv",
  ahilyanagar: "Ahmadnagar",
  ahmednagar: "Ahmadnagar",
  ahmedabad: "Ahmadabad",
  mohali: "S.A.S. Nagar (Mohali)",
  "sas nagar": "S.A.S. Nagar (Mohali)",
  "port blair": "Sri Vijaya Puram",
  leh: "Leh Ladakh",
  haridwar: "Hardwar",
  haldwani: "Haldwani-cum-Kathgodam",
  darjeeling: "Darjiling",
  dharamshala: "Dharmsala",
  "bihar sharif": "Biharsharif",
  bardhaman: "Barddhaman",
  burdwan: "Barddhaman",
  purulia: "Puruliya",
  hazaribagh: "Hazaribag",
  koderma: "Kodarma",
  daltonganj: "Medininagar (Daltonganj)",
  rourkela: "Raurkela",
  balasore: "Baleshwar",
  berhampur: "Brahmapur",
  sibsagar: "Sivasagar",
  bhiwandi: "Bhiwandi Nizampur",
  "pimpri-chinchwad": "Pimpri Chinchwad",
  pcmc: "Pimpri Chinchwad",
  "vasai-virar": "Vasai-Virar City",
  kalyan: "Kalyan-Dombivli",
  dombivli: "Kalyan-Dombivli",
  nanded: "Nanded Waghala",
  sangli: "Sangli Miraj Kupwad",
  gondia: "Gondiya",
  beed: "Bid",
  buldhana: "Buldana",
  chittorgarh: "Chittaurgarh",
  dholpur: "Dhaulpur",
  jhunjhunu: "Jhunjhunun",
  jalore: "Jalor",
  "sri ganganagar": "Ganganagar",
  baramulla: "Baramula",
  poonch: "Punch",
  rajouri: "Rajauri",
  shopian: "Shupiyan",
  budgam: "Badgam",
  ooty: "Udhagamandalam",
  kanchipuram: "Kancheepuram",
  thoothukudi: "Thoothukkudi",
  tuticorin: "Thoothukkudi",
  villupuram: "Viluppuram",
  alleppey: "Alappuzha",
  quilon: "Kollam",
  palghat: "Palakkad",
  trichur: "Thrissur",
  cannanore: "Kannur",
  midnapore: "Medinipur",
  narmadapuram: "Hoshangabad",
  "greater noida west": "Greater Noida",
  "noida extension": "Greater Noida",
  manesar: "Manesar (154)",
  "rajaori": "Rajauri",
  raebareli: "Rae Bareli",
  bhilai: "Bhilai Nagar",
};

const REVERSE_ALIAS_TERMS: Record<string, string[]> = {};
for (const [alias, canonical] of Object.entries(INDIA_CITY_ALIASES)) {
  const key = canonical.toLowerCase();
  if (!REVERSE_ALIAS_TERMS[key]) REVERSE_ALIAS_TERMS[key] = [];
  REVERSE_ALIAS_TERMS[key].push(alias);
}

/** Returns all cities in a given Indian state/UT (optionally filtered by query). */
export function getCitiesByState(state: string, query = "", limit = 120): IndiaCityEntry[] {
  const list = STATE_CITY_MAP.get(state) || [];
  const needle = query.trim().toLowerCase();
  if (!needle) return list.slice(0, limit);

  const aliasTarget = INDIA_CITY_ALIASES[needle];
  const scored: { entry: IndiaCityEntry; score: number }[] = [];
  for (const entry of list) {
    const lowerName = entry.name.toLowerCase();
    const aliases = REVERSE_ALIAS_TERMS[lowerName] || [];
    let score = 0;
    if (lowerName === needle || (aliasTarget && entry.name === aliasTarget)) {
      score = 100;
    } else if (lowerName.startsWith(needle)) {
      score = 80;
    } else if (aliases.some((a) => a.startsWith(needle))) {
      score = 75;
    } else if (lowerName.includes(needle)) {
      score = 60;
    } else if (aliases.some((a) => a.includes(needle))) {
      score = 55;
    }
    if (score > 0) scored.push({ entry, score });
  }
  scored.sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name));
  return scored.slice(0, limit).map((s) => s.entry);
}

/** Total city count inside a state/UT. */
export function getCityCountForState(state: string): number {
  return (STATE_CITY_MAP.get(state) || []).length;
}

/** Looks up the state/UT name for a canonical city name (if present). */
export function getStateForCity(city: string): string {
  return CITY_TO_STATE_MAP.get(city.trim().toLowerCase()) || "";
}

/**
 * Filter all 7,732+ Indian cities by city name, state name, or alias.
 * Returns popular cities first when query is empty.
 */
export function filterIndiaCities(query: string, limit = 80): IndiaCityEntry[] {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    const popular = INDIA_CITY_RECORDS.filter((c) => c.isPopular);
    const rest = INDIA_CITY_RECORDS.filter((c) => !c.isPopular);
    return [...popular, ...rest].slice(0, limit);
  }

  const aliasTarget = INDIA_CITY_ALIASES[needle];
  const scored: { entry: IndiaCityEntry; score: number }[] = [];

  for (const entry of INDIA_CITY_RECORDS) {
    const lowerName = entry.name.toLowerCase();
    const lowerState = entry.state.toLowerCase();
    const aliases = REVERSE_ALIAS_TERMS[lowerName] || [];

    let score = 0;
    if (lowerName === needle || (aliasTarget && entry.name === aliasTarget)) {
      score = 100 + (entry.isPopular ? 10 : 0);
    } else if (lowerName.startsWith(needle)) {
      score = 80 + (entry.isPopular ? 10 : 0);
    } else if (aliases.some((a) => a.startsWith(needle))) {
      score = 75 + (entry.isPopular ? 10 : 0);
    } else if (lowerName.includes(needle)) {
      score = 60 + (entry.isPopular ? 5 : 0);
    } else if (aliases.some((a) => a.includes(needle))) {
      score = 55;
    } else if (lowerState.includes(needle)) {
      score = 30 + (entry.isPopular ? 5 : 0);
    }

    if (score > 0) scored.push({ entry, score });
  }

  scored.sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name));
  return scored.slice(0, limit).map((s) => s.entry);
}

/** Unique canonical city names (for backward-compatible checks). */
export const INDIA_UNIQUE_CITY_NAMES: string[] = Array.from(UNIQUE_NAME_SET).sort((a, b) =>
  a.localeCompare(b)
);
