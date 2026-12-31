export interface SpecFieldDef {
  key: string;
  label: string;
  placeholder: string;
  type: "text" | "select" | "number";
  options?: string[];
  required: boolean;
}

export const CATEGORY_REQUIRED_SPECS: Record<string, SpecFieldDef[]> = {
  phones: [
    { key: "screenSize", label: "Screen Size / Variant", placeholder: 'e.g. 6.1" Natural Titanium', type: "text", required: true },
    { key: "biometricsOk", label: "Face ID / Fingerprint", placeholder: "Select status", type: "select", options: ["Working OK", "Issue disclosed"], required: true },
    { key: "originalCharger", label: "Original Cable / Charger", placeholder: "Select option", type: "select", options: ["Included", "Cable only", "Not included"], required: true },
    { key: "simType", label: "SIM / Connectivity", placeholder: "Select variant", type: "select", options: ["Indian Unit (Dual/eSIM)", "Wi-Fi Only (Indian Unit)", "Global / Imported"], required: true },
  ],
  laptops: [
    { key: "processor", label: "Processor / Chip", placeholder: "e.g. Apple M2, i7-1260P", type: "text", required: true },
    { key: "screenSize", label: "Display Size & Res", placeholder: 'e.g. 13.6" Liquid Retina', type: "text", required: true },
    { key: "cycleCount", label: "Battery Cycle Count", placeholder: "e.g. 48", type: "number", required: true },
    { key: "chargerIncluded", label: "Original Charger", placeholder: "Select option", type: "select", options: ["Original adapter included", "Third-party PD adapter", "Not included"], required: true },
  ],
  pc: [
    { key: "componentType", label: "Component Sub-Type", placeholder: "Select type", type: "select", options: ["Graphics Card (GPU)", "Monitor", "Processor (CPU)", "Motherboard / RAM", "SSD / PSU / Peripheral"], required: true },
    { key: "keyOutput", label: "VRAM / Resolution / Spec", placeholder: "e.g. 12GB GDDR6X or 27\" 4K IPS", type: "text", required: true },
    { key: "usageHistory", label: "Usage History", placeholder: "Select history", type: "select", options: ["Personal gaming only", "Office / design work", "Light home use", "Disclosed heavy load"], required: true },
    { key: "stressTested", label: "Temp / Dead-Pixel Check", placeholder: "e.g. 66°C max FurMark / 0 dead pixels", type: "text", required: true },
  ],
  desktops: [
    { key: "setupType", label: "Item Type", placeholder: "Select type", type: "select", options: ["Full Desktop / Tower", "All-in-One / Mini PC", "Keyboard", "Mouse", "Keyboard / Mouse", "Router / Networking", "Printer / Scanner", "Webcam", "UPS / Dock / Accessory"], required: true },
    { key: "keySpecs", label: "CPU / Connectivity / Spec", placeholder: "e.g. i5-13400, 16GB RAM or Mechanical RGB", type: "text", required: true },
    { key: "usageHistory", label: "Usage History", placeholder: "Select history", type: "select", options: ["Light home use", "Office / work setup", "Personal gaming", "Disclosed heavy load"], required: true },
    { key: "accessoriesIncluded", label: "Cables / Power Included", placeholder: "e.g. Power cord, USB receiver, dongle", type: "text", required: true },
  ],
  appliances: [
    { key: "applianceType", label: "Appliance Type", placeholder: "Select type", type: "select", options: ["Smart TV / LED TV", "Refrigerator / Fridge", "Washing Machine", "Air Conditioner (AC)", "Microwave / Kitchen", "Air / Water Purifier", "Other Home Electronics"], required: true },
    { key: "capacitySize", label: "Size / Capacity", placeholder: 'e.g. 55" 4K, 260L, 7kg, 1.5 Ton', type: "text", required: true },
    { key: "energyRating", label: "Star / Efficiency Rating", placeholder: "Select rating", type: "select", options: ["5 Star", "4 Star", "3 Star", "N/A / Not listed"], required: true },
    { key: "workingCondition", label: "Functional Check", placeholder: "e.g. Cools fast, remote included, zero leaks", type: "text", required: true },
  ],
  audio: [
    { key: "deviceType", label: "Device Type", placeholder: "Select type", type: "select", options: ["Over-Ear Headphones", "Wireless Earbuds", "Smartwatch", "Bluetooth Speaker"], required: true },
    { key: "fitSize", label: "Size / Strap / Fit", placeholder: "e.g. 49mm Alpine Loop or Standard", type: "text", required: true },
    { key: "unpairedReady", label: "Account / iCloud Reset", placeholder: "Select status", type: "select", options: ["Unpaired & reset ready", "Will reset at meetup"], required: true },
    { key: "accessories", label: "Case / Extra Tips / Band", placeholder: "e.g. Hard case + airline adapter", type: "text", required: true },
  ],
  cameras: [
    { key: "kitType", label: "Body / Lens Type", placeholder: "Select type", type: "select", options: ["Mirrorless Body + Lens", "Mirrorless Body Only", "DSLR Kit", "Lens Only"], required: true },
    { key: "shutterCount", label: "Exact Shutter Count", placeholder: "e.g. 4200 (or 0 for lens)", type: "number", required: true },
    { key: "sensorCheck", label: "Sensor / Glass Condition", placeholder: "Select status", type: "select", options: ["Dust-free & fungus-free", "Minor dust (no image impact)", "Needs cleaning (disclosed)"], required: true },
    { key: "mountIncluded", label: "Mount & Batteries", placeholder: "e.g. Fuji X-mount, 2x batteries", type: "text", required: true },
  ],
  gaming: [
    { key: "edition", label: "Console / Edition", placeholder: "Select edition", type: "select", options: ["Disc Edition", "Digital Edition", "Handheld PC / OLED", "VR / Accessory"], required: true },
    { key: "controllers", label: "Controllers Included", placeholder: "e.g. 1x DualSense (no drift)", type: "text", required: true },
    { key: "warrantySeal", label: "Factory Seal Status", placeholder: "Select status", type: "select", options: ["Intact — never opened", "Opened for cleaning (disclosed)", "Repaired (disclosed)"], required: true },
    { key: "gamesIncluded", label: "Bundled Discs / Cables", placeholder: "e.g. HDMI 2.1 + Spider-Man 2 disc", type: "text", required: true },
  ],
};

export function getSpecFieldsForCategory(category: string): SpecFieldDef[] {
  return CATEGORY_REQUIRED_SPECS[category] || [];
}

export function validateCategorySpecs(
  category: string,
  specs: Record<string, string | number | undefined | null>
): { ok: boolean; missing: string[] } {
  const defs = getSpecFieldsForCategory(category);
  const missing: string[] = [];
  for (const field of defs) {
    if (!field.required) continue;
    const raw = specs[field.key];
    if (raw === undefined || raw === null || String(raw).trim() === "") {
      missing.push(field.label);
    }
  }
  return { ok: missing.length === 0, missing };
}

export function safeParseCategorySpecs(json: string): Record<string, string> {
  try {
    const parsed = JSON.parse(json);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (v !== null && v !== undefined && String(v).trim() !== "") {
          out[k] = String(v);
        }
      }
      return out;
    }
    return {};
  } catch {
    return {};
  }
}

export function getSpecLabel(category: string, key: string): string {
  const found = getSpecFieldsForCategory(category).find((f) => f.key === key);
  return found?.label || key;
}
