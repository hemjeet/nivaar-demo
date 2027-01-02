/**
 * Comprehensive India Vehicles Catalog Seed (idempotent, batched for speed).
 * Expands Cars, Motorcycles, Scooters, Bicycles, Commercial Vehicles, and
 * Vehicle Parts & Accessories with OLX-style brand/model/trim coverage.
 *
 * SAFETY: Strictly targets whichever DATABASE_URL is in .env (nivaar-dev).
 * Uses in-memory dedup + createMany so seeding hundreds of models finishes fast.
 */
import { PrismaClient } from "@prisma/client";
import { normalizeCatalogKey, slugifyCatalog } from "../src/lib/catalogUtils";

const prisma = new PrismaClient();

interface VariantSeed {
  label: string;
  colors?: string[];
  specs?: Record<string, string>;
}

interface ModelSeed {
  categoryId: string;
  deviceType: string;
  brand: string;
  isRegional?: boolean;
  model: string;
  defaultSpecs?: Record<string, string>;
  variants: VariantSeed[];
}

const CAR_COLORS = ["White", "Silver", "Grey", "Black", "Red", "Blue", "Brown / Beige"];
const BIKE_COLORS = ["Black", "Matte Black", "Red", "Blue", "White", "Silver / Grey", "Green"];
const SCOOTER_COLORS = ["White", "Black", "Matte Grey", "Blue", "Red", "Silver"];

const v = (
  label: string,
  specs?: Record<string, string>,
  colors: string[] = CAR_COLORS
): VariantSeed => ({ label, colors, specs });

const bv = (label: string, colors: string[] = BIKE_COLORS): VariantSeed => ({
  label,
  colors,
});

const sv = (label: string, colors: string[] = SCOOTER_COLORS): VariantSeed => ({
  label,
  colors,
});

const PT = { fuelType: "Petrol", transmission: "Manual" };
const PA = { fuelType: "Petrol", transmission: "Automatic (AMT/CVT/DCT/AT)" };
const PI = { fuelType: "Petrol", transmission: "iMT" };
const DT = { fuelType: "Diesel", transmission: "Manual" };
const DA = { fuelType: "Diesel", transmission: "Automatic (AMT/CVT/DCT/AT)" };
const CN = { fuelType: "CNG", transmission: "Manual" };
const EV = { fuelType: "Electric (EV)", transmission: "Automatic (AMT/CVT/DCT/AT)" };
const HY = { fuelType: "Hybrid", transmission: "Automatic (AMT/CVT/DCT/AT)" };

function car(
  deviceType: string,
  brand: string,
  model: string,
  variants: VariantSeed[],
  isRegional = false
): ModelSeed {
  return { categoryId: "cars", deviceType, brand, model, variants, isRegional };
}

function bike(
  deviceType: string,
  brand: string,
  model: string,
  variants: string[],
  isRegional = false
): ModelSeed {
  return {
    categoryId: "motorcycles",
    deviceType,
    brand,
    model,
    variants: variants.map((label) => bv(label)),
    isRegional,
  };
}

function scooter(
  deviceType: string,
  brand: string,
  model: string,
  variants: string[],
  isRegional = false
): ModelSeed {
  return {
    categoryId: "scooters",
    deviceType,
    brand,
    model,
    variants: variants.map((label) => sv(label)),
    isRegional,
  };
}

function bicycle(
  deviceType: string,
  brand: string,
  model: string,
  variants: string[],
  isRegional = false
): ModelSeed {
  return {
    categoryId: "bicycles",
    deviceType,
    brand,
    model,
    variants: variants.map((label) => ({
      label,
      colors: ["Black", "Blue", "Red", "Grey", "Green", "White"],
    })),
    isRegional,
  };
}

function comm(
  deviceType: string,
  brand: string,
  model: string,
  variants: string[],
  isRegional = false
): ModelSeed {
  return {
    categoryId: "commercial-vehicles",
    deviceType,
    brand,
    model,
    variants: variants.map((label) => ({ label, colors: ["White", "Blue", "Yellow", "Silver"] })),
    isRegional,
  };
}

function part(
  deviceType: string,
  brand: string,
  model: string,
  variants: string[],
  isRegional = false
): ModelSeed {
  return {
    categoryId: "vehicle-parts-accessories",
    deviceType,
    brand,
    model,
    variants: variants.map((label) => ({ label, colors: ["Black", "Matte Black", "Silver", "Red", "Blue"] })),
    isRegional,
  };
}

const VEHICLES_CATALOG: ModelSeed[] = [
  // ═══════════════════════════════════════════════════════════════════════════
  // 1. CARS (~25 Brands, 130+ Models, 500+ Variants)
  // ═══════════════════════════════════════════════════════════════════════════

  // Maruti Suzuki (India's #1 used-car volume brand)
  car("Hatchback", "Maruti Suzuki", "Alto 800", [
    v("STD Petrol MT", PT), v("LX Petrol MT", PT), v("LXi Petrol MT", PT), v("VXi Petrol MT", PT), v("LXi CNG", CN),
  ], true),
  car("Hatchback", "Maruti Suzuki", "Alto K10", [
    v("STD Petrol MT", PT), v("LXi Petrol MT", PT), v("VXi Petrol MT", PT), v("VXi+ Petrol MT", PT), v("VXi AGS AMT", PA), v("VXi+ AGS AMT", PA), v("VXi S-CNG", CN),
  ], true),
  car("Hatchback", "Maruti Suzuki", "S-Presso", [
    v("STD Petrol MT", PT), v("LXi Petrol MT", PT), v("VXi Petrol MT", PT), v("VXi+ Petrol MT", PT), v("VXi+ AGS AMT", PA), v("VXi S-CNG", CN),
  ], true),
  car("Hatchback", "Maruti Suzuki", "Celerio", [
    v("LXi Petrol MT", PT), v("VXi Petrol MT", PT), v("ZXi Petrol MT", PT), v("ZXi+ Petrol MT", PT), v("VXi AGS AMT", PA), v("ZXi+ AGS AMT", PA), v("VXi S-CNG", CN),
  ], true),
  car("Hatchback", "Maruti Suzuki", "Wagon R", [
    v("LXi 1.0 Petrol MT", PT), v("VXi 1.0 Petrol MT", PT), v("VXi 1.0 AGS", PA), v("ZXi 1.2 Petrol MT", PT), v("ZXi+ 1.2 Petrol MT", PT), v("ZXi+ 1.2 AGS", PA), v("VXi S-CNG", CN),
  ], true),
  car("Hatchback", "Maruti Suzuki", "Ignis", [
    v("Sigma Petrol MT", PT), v("Delta Petrol MT", PT), v("Zeta Petrol MT", PT), v("Alpha Petrol MT", PT), v("Delta AMT", PA), v("Zeta AMT", PA), v("Alpha AMT", PA),
  ], true),
  car("Hatchback", "Maruti Suzuki", "Swift", [
    v("LXi Petrol MT", PT), v("VXi Petrol MT", PT), v("ZXi Petrol MT", PT), v("ZXi+ Petrol MT", PT), v("VXi AGS AMT", PA), v("ZXi AGS AMT", PA), v("ZXi+ AGS AMT", PA), v("VXi S-CNG", CN), v("VDi Diesel MT", DT), v("ZDi Diesel MT", DT),
  ], true),
  car("Hatchback", "Maruti Suzuki", "Baleno", [
    v("Sigma Petrol MT", PT), v("Delta Petrol MT", PT), v("Zeta Petrol MT", PT), v("Alpha Petrol MT", PT), v("Delta AGS/CVT", PA), v("Zeta AGS/CVT", PA), v("Alpha AGS/CVT", PA), v("Zeta S-CNG", CN), v("Delta Diesel MT", DT),
  ], true),
  car("Hatchback", "Maruti Suzuki", "Ritz", [
    v("LXi Petrol MT", PT), v("VXi Petrol MT", PT), v("ZXi Petrol MT", PT), v("VDi Diesel MT", DT), v("ZDi Diesel MT", DT),
  ], true),
  car("Hatchback", "Maruti Suzuki", "A-Star", [
    v("LXi Petrol MT", PT), v("VXi Petrol MT", PT), v("ZXi Petrol MT", PT), v("VXi AT", PA),
  ], true),
  car("Hatchback", "Maruti Suzuki", "Zen Estilo", [
    v("LX Petrol MT", PT), v("LXi Petrol MT", PT), v("VXi Petrol MT", PT),
  ], true),
  car("Sedan", "Maruti Suzuki", "Dzire", [
    v("LXi Petrol MT", PT), v("VXi Petrol MT", PT), v("ZXi Petrol MT", PT), v("ZXi+ Petrol MT", PT), v("VXi AGS AMT", PA), v("ZXi+ AGS AMT", PA), v("VXi S-CNG", CN), v("VDi Diesel MT", DT), v("ZDi Diesel MT", DT),
  ], true),
  car("Sedan", "Maruti Suzuki", "Ciaz", [
    v("Sigma Petrol MT", PT), v("Delta Petrol MT", PT), v("Zeta Petrol MT", PT), v("Alpha Petrol MT", PT), v("Zeta Petrol AT", PA), v("Alpha Petrol AT", PA), v("Delta Diesel MT", DT), v("Alpha Diesel MT", DT),
  ], true),
  car("Sedan", "Maruti Suzuki", "SX4", [
    v("VXi Petrol MT", PT), v("ZXi Petrol MT", PT), v("VDi Diesel MT", DT), v("ZDi Diesel MT", DT),
  ], true),
  car("Compact SUV", "Maruti Suzuki", "Fronx", [
    v("Sigma Petrol MT", PT), v("Delta Petrol MT", PT), v("Delta+ Turbo MT", PT), v("Zeta Turbo MT", PT), v("Alpha Turbo MT", PT), v("Alpha Turbo AT", PA), v("Delta S-CNG", CN),
  ], true),
  car("Compact SUV", "Maruti Suzuki", "Brezza", [
    v("LXi Petrol MT", PT), v("VXi Petrol MT", PT), v("ZXi Petrol MT", PT), v("ZXi+ Petrol MT", PT), v("ZXi Petrol AT", PA), v("ZXi+ Petrol AT", PA), v("VXi S-CNG", CN),
  ], true),
  car("Compact SUV", "Maruti Suzuki", "Vitara Brezza", [
    v("LDi Diesel MT", DT), v("VDi Diesel MT", DT), v("ZDi Diesel MT", DT), v("ZDi+ Diesel MT", DT), v("VXi Petrol MT", PT), v("ZXi+ Petrol AT", PA),
  ], true),
  car("SUV", "Maruti Suzuki", "Grand Vitara", [
    v("Sigma Smart Hybrid MT", PT), v("Delta Smart Hybrid MT", PT), v("Zeta Smart Hybrid MT", PT), v("Alpha Smart Hybrid MT", PT), v("Alpha Smart Hybrid AT", PA), v("Zeta+ Strong Hybrid eCVT", HY), v("Alpha+ Strong Hybrid eCVT", HY), v("Delta S-CNG", CN),
  ], true),
  car("SUV", "Maruti Suzuki", "Jimny", [
    v("Zeta 4x4 MT", PT), v("Alpha 4x4 MT", PT), v("Zeta 4x4 AT", PA), v("Alpha 4x4 AT", PA),
  ], true),
  car("SUV", "Maruti Suzuki", "Gypsy", [
    v("King Soft Top 4x4", PT), v("King Hard Top 4x4", PT),
  ], true),
  car("MPV / MUV", "Maruti Suzuki", "Ertiga", [
    v("LXi Petrol MT", PT), v("VXi Petrol MT", PT), v("ZXi Petrol MT", PT), v("ZXi+ Petrol MT", PT), v("VXi AT", PA), v("ZXi+ AT", PA), v("VXi S-CNG", CN), v("ZXi S-CNG", CN), v("VDi Diesel MT", DT),
  ], true),
  car("MPV / MUV", "Maruti Suzuki", "XL6", [
    v("Zeta Petrol MT", PT), v("Alpha Petrol MT", PT), v("Alpha+ Petrol MT", PT), v("Alpha+ Petrol AT", PA), v("Zeta S-CNG", CN),
  ], true),
  car("MPV / MUV", "Maruti Suzuki", "Invicto", [
    v("Zeta+ 7-Str Hybrid", HY), v("Zeta+ 8-Str Hybrid", HY), v("Alpha+ 7-Str Hybrid", HY),
  ], true),
  car("Van", "Maruti Suzuki", "Eeco", [
    v("5-Seater STD Petrol", PT), v("7-Seater STD Petrol", PT), v("5-Seater AC Petrol", PT), v("5-Seater AC CNG", CN),
  ], true),
  car("Van", "Maruti Suzuki", "Omni", [
    v("5-Seater Petrol", PT), v("8-Seater Petrol", PT), v("LPG", { fuelType: "LPG", transmission: "Manual" }),
  ], true),

  // Hyundai
  car("Hatchback", "Hyundai", "Eon", [
    v("D-Lite Petrol MT", PT), v("Era+ Petrol MT", PT), v("Magna+ Petrol MT", PT), v("Sportz Petrol MT", PT),
  ]),
  car("Hatchback", "Hyundai", "Santro", [
    v("Era Executive Petrol MT", PT), v("Magna Petrol MT", PT), v("Sportz Petrol MT", PT), v("Asta Petrol MT", PT), v("Sportz AMT", PA), v("Magna CNG", CN),
  ]),
  car("Hatchback", "Hyundai", "i10", [
    v("Era Petrol MT", PT), v("Magna Petrol MT", PT), v("Sportz Petrol MT", PT), v("Asta Petrol MT", PT),
  ]),
  car("Hatchback", "Hyundai", "Grand i10", [
    v("Era Petrol MT", PT), v("Magna Petrol MT", PT), v("Sportz Petrol MT", PT), v("Asta Petrol MT", PT), v("Sportz AT", PA), v("Magna Diesel MT", DT),
  ]),
  car("Hatchback", "Hyundai", "Grand i10 Nios", [
    v("Era Petrol MT", PT), v("Magna Petrol MT", PT), v("Sportz Petrol MT", PT), v("Asta Petrol MT", PT), v("Sportz AMT", PA), v("Asta AMT", PA), v("Magna Corporate CNG", CN), v("Sportz CNG", CN),
  ]),
  car("Hatchback", "Hyundai", "i20", [
    v("Era Petrol MT", PT), v("Magna Petrol MT", PT), v("Sportz Petrol MT", PT), v("Asta Petrol MT", PT), v("Asta(O) Petrol MT", PT), v("Sportz IVT CVT", PA), v("Asta(O) IVT CVT", PA), v("Asta(O) Turbo DCT", PA), v("Sportz Diesel MT", DT),
  ]),
  car("Hatchback", "Hyundai", "i20 N Line", [
    v("N6 Turbo MT", PT), v("N8 Turbo MT", PT), v("N6 Turbo DCT", PA), v("N8 Turbo DCT", PA),
  ]),
  car("Hatchback", "Hyundai", "i20 Active", [
    v("1.2 S Petrol MT", PT), v("1.2 SX Petrol MT", PT), v("1.4 SX Diesel MT", DT),
  ]),
  car("Sedan", "Hyundai", "Xcent", [
    v("Base Petrol MT", PT), v("S Petrol MT", PT), v("SX Petrol MT", PT), v("SX(O) Diesel MT", DT),
  ]),
  car("Sedan", "Hyundai", "Aura", [
    v("E Petrol MT", PT), v("S Petrol MT", PT), v("SX Petrol MT", PT), v("SX+ AMT", PA), v("S CNG", CN), v("SX CNG", CN),
  ]),
  car("Sedan", "Hyundai", "Verna", [
    v("EX Petrol MT", PT), v("S Petrol MT", PT), v("SX Petrol MT", PT), v("SX(O) Petrol MT", PT), v("SX IVT CVT", PA), v("SX(O) Turbo DCT", PA), v("SX Diesel MT", DT), v("SX(O) Diesel AT", DA),
  ]),
  car("Sedan", "Hyundai", "Elantra", [
    v("S Petrol MT", PT), v("SX Petrol AT", PA), v("SX(O) Petrol AT", PA), v("SX(O) Diesel AT", DA),
  ]),
  car("Compact SUV", "Hyundai", "Exter", [
    v("EX Petrol MT", PT), v("S Petrol MT", PT), v("SX Petrol MT", PT), v("SX(O) Connect MT", PT), v("SX AMT", PA), v("SX(O) AMT", PA), v("S Dual-CNG", CN), v("SX Dual-CNG", CN),
  ]),
  car("Compact SUV", "Hyundai", "Venue", [
    v("E Petrol MT", PT), v("S Petrol MT", PT), v("S(O) Petrol MT", PT), v("SX Petrol MT", PT), v("SX(O) Turbo DCT", PA), v("S(O) iMT", PI), v("SX Diesel MT", DT), v("SX(O) Diesel MT", DT),
  ]),
  car("SUV", "Hyundai", "Creta", [
    v("E Petrol MT", PT), v("EX Petrol MT", PT), v("S Petrol MT", PT), v("SX Petrol MT", PT), v("SX(O) Petrol MT", PT), v("SX IVT CVT", PA), v("SX(O) IVT CVT", PA), v("SX(O) Turbo DCT", PA), v("S Diesel MT", DT), v("SX Diesel MT", DT), v("SX(O) Diesel AT", DA),
  ]),
  car("SUV", "Hyundai", "Alcazar", [
    v("Executive Petrol MT", PT), v("Prestige Petrol MT", PT), v("Platinum Turbo DCT", PA), v("Signature Turbo DCT", PA), v("Platinum Diesel AT", DA), v("Signature Diesel AT", DA),
  ]),
  car("SUV", "Hyundai", "Tucson", [
    v("Platinum Petrol AT", PA), v("Signature Petrol AT", PA), v("Platinum Diesel AT", DA), v("Signature 4WD Diesel AT", DA),
  ]),
  car("Electric Car (EV)", "Hyundai", "Kona Electric", [
    v("Premium 39.2 kWh EV", EV),
  ]),
  car("Electric Car (EV)", "Hyundai", "Ioniq 5", [
    v("72.6 kWh RWD EV", EV),
  ]),

  // Tata Motors
  car("Hatchback", "Tata Motors", "Nano", [
    v("STD Petrol MT", PT), v("LX Petrol MT", PT), v("XT Petrol MT", PT), v("XTA AMT", PA),
  ], true),
  car("Hatchback", "Tata Motors", "Indica Vista", [
    v("GLS Petrol MT", PT), v("VX Diesel MT", DT), v("ZX Diesel MT", DT),
  ], true),
  car("Hatchback", "Tata Motors", "Tiago", [
    v("XE Petrol MT", PT), v("XM Petrol MT", PT), v("XT Petrol MT", PT), v("XZ Petrol MT", PT), v("XZ+ Petrol MT", PT), v("XZA+ AMT", PA), v("XT iCNG", CN), v("XZ+ iCNG", CN),
  ], true),
  car("Electric Car (EV)", "Tata Motors", "Tiago EV", [
    v("XE Medium Range EV", EV), v("XT Medium Range EV", EV), v("XT Long Range EV", EV), v("XZ+ Long Range EV", EV), v("XZ+ Tech LUX LR EV", EV),
  ], true),
  car("Hatchback", "Tata Motors", "Altroz", [
    v("XE Petrol MT", PT), v("XM+ Petrol MT", PT), v("XT Petrol MT", PT), v("XZ Petrol MT", PT), v("XZ+ Petrol MT", PT), v("XZA+ DCA AT", PA), v("XZ iCNG", CN), v("XZ+ Diesel MT", DT), v("Racer R3 Turbo", PT),
  ], true),
  car("Sedan", "Tata Motors", "Tigor", [
    v("XE Petrol MT", PT), v("XM Petrol MT", PT), v("XZ Petrol MT", PT), v("XZ+ Petrol MT", PT), v("XZA+ AMT", PA), v("XZ+ iCNG", CN),
  ], true),
  car("Electric Car (EV)", "Tata Motors", "Tigor EV", [
    v("XE EV", EV), v("XT EV", EV), v("XZ+ EV", EV), v("XZ+ LUX EV", EV),
  ], true),
  car("Sedan", "Tata Motors", "Zest", [
    v("XMS Petrol MT", PT), v("XT Petrol MT", PT), v("XMA Diesel AMT", DA), v("XT Diesel MT", DT),
  ], true),
  car("Compact SUV", "Tata Motors", "Punch", [
    v("Pure Petrol MT", PT), v("Adventure Petrol MT", PT), v("Accomplished Petrol MT", PT), v("Creative Petrol MT", PT), v("Adventure AMT", PA), v("Creative AMT", PA), v("Adventure iCNG", CN), v("Accomplished iCNG", CN),
  ], true),
  car("Electric Car (EV)", "Tata Motors", "Punch EV", [
    v("Smart 25 kWh EV", EV), v("Adventure 25 kWh EV", EV), v("Adventure LR 35 kWh EV", EV), v("Empowered+ LR EV", EV),
  ], true),
  car("Compact SUV", "Tata Motors", "Nexon", [
    v("Smart Petrol MT", PT), v("Pure Petrol MT", PT), v("Creative Petrol MT", PT), v("Fearless Petrol MT", PT), v("Creative+ DCA AT", PA), v("Fearless+ DCA AT", PA), v("Pure Diesel MT", DT), v("Creative Diesel MT", DT), v("Fearless Diesel AMT", DA), v("Creative iCNG", CN),
  ], true),
  car("Electric Car (EV)", "Tata Motors", "Nexon EV", [
    v("Creative MR EV", EV), v("Fearless MR EV", EV), v("Empowered LR EV", EV), v("Empowered+ 45 kWh EV", EV),
  ], true),
  car("SUV", "Tata Motors", "Curvv", [
    v("Smart Petrol MT", PT), v("Pure+ Turbo MT", PT), v("Creative+ Turbo DCA", PA), v("Accomplished+ A Turbo DCA", PA), v("Accomplished+ A Diesel DCA", DA),
  ], true),
  car("Electric Car (EV)", "Tata Motors", "Curvv EV", [
    v("Creative 45 kWh EV", EV), v("Accomplished 55 kWh EV", EV), v("Empowered+ A 55 kWh EV", EV),
  ], true),
  car("SUV", "Tata Motors", "Harrier", [
    v("Smart Diesel MT", DT), v("Pure Diesel MT", DT), v("Adventure Diesel MT", DT), v("Fearless Diesel MT", DT), v("Adventure+ Diesel AT", DA), v("Fearless+ Dark AT", DA),
  ], true),
  car("SUV", "Tata Motors", "Safari", [
    v("Smart Diesel MT", DT), v("Pure Diesel MT", DT), v("Adventure+ Diesel MT", DT), v("Accomplished+ Diesel AT", DA), v("Accomplished+ Dark 6-Str AT", DA),
  ], true),
  car("SUV", "Tata Motors", "Hexa", [
    v("XE Diesel MT", DT), v("XM Diesel MT", DT), v("XT Diesel MT", DT), v("XTA Diesel AT", DA), v("XT 4x4 Diesel MT", DT),
  ], true),

  // Mahindra
  car("Compact SUV", "Mahindra", "KUV100", [
    v("K2+ Petrol MT", PT), v("K4+ Petrol MT", PT), v("K6+ Petrol MT", PT), v("K8 Diesel MT", DT),
  ], true),
  car("Compact SUV", "Mahindra", "XUV300", [
    v("W4 Petrol MT", PT), v("W6 Petrol MT", PT), v("W8 Petrol MT", PT), v("W8(O) Petrol MT", PT), v("W8(O) AMT", PA), v("W8(O) Diesel MT", DT),
  ], true),
  car("Compact SUV", "Mahindra", "XUV 3XO", [
    v("MX1 Petrol MT", PT), v("MX2 Pro Petrol MT", PT), v("MX3 Petrol AT", PA), v("AX5 Petrol MT", PT), v("AX5 L Turbo AT", PA), v("AX7 L Turbo AT", PA), v("AX5 Diesel MT", DT), v("AX7 Diesel AMT", DA),
  ], true),
  car("Electric Car (EV)", "Mahindra", "XUV400 EV", [
    v("EC Pro 34.5 kWh EV", EV), v("EL Pro 39.4 kWh EV", EV),
  ], true),
  car("SUV", "Mahindra", "Bolero", [
    v("B4 Diesel MT", DT), v("B6 Diesel MT", DT), v("B6(O) Diesel MT", DT),
  ], true),
  car("SUV", "Mahindra", "Bolero Neo", [
    v("N4 Diesel MT", DT), v("N8 Diesel MT", DT), v("N10 Diesel MT", DT), v("N10(O) Diesel MT", DT),
  ], true),
  car("SUV", "Mahindra", "TUV300", [
    v("T4+ Diesel MT", DT), v("T8 Diesel MT", DT), v("T10 Diesel MT", DT), v("T8 AMT", DA),
  ], true),
  car("SUV", "Mahindra", "Thar", [
    v("AX(O) RWD Diesel MT", DT), v("LX RWD Diesel MT", DT), v("LX RWD Petrol AT", PA), v("LX 4x4 Petrol MT", PT), v("LX 4x4 Petrol AT", PA), v("LX 4x4 Diesel MT", DT), v("LX 4x4 Diesel AT", DA),
  ], true),
  car("SUV", "Mahindra", "Thar Roxx", [
    v("MX1 Petrol MT", PT), v("MX3 Diesel AT", DA), v("AX5L Diesel 4x4 AT", DA), v("AX7L Petrol AT", PA), v("AX7L Diesel 4x4 AT", DA),
  ], true),
  car("SUV", "Mahindra", "Scorpio", [
    v("S3+ Diesel MT", DT), v("S5 Diesel MT", DT), v("S7 Diesel MT", DT), v("S11 Diesel MT", DT), v("S11 4WD Diesel MT", DT),
  ], true),
  car("SUV", "Mahindra", "Scorpio Classic", [
    v("S Diesel MT", DT), v("S11 Diesel MT", DT),
  ], true),
  car("SUV", "Mahindra", "Scorpio-N", [
    v("Z2 Petrol MT", PT), v("Z4 Petrol MT", PT), v("Z6 Diesel MT", DT), v("Z8 Diesel MT", DT), v("Z8 L Petrol AT", PA), v("Z8 L Diesel AT", DA), v("Z8 L 4XPLOR Diesel AT", DA),
  ], true),
  car("SUV", "Mahindra", "XUV500", [
    v("W5 Diesel MT", DT), v("W7 Diesel MT", DT), v("W9 Diesel MT", DT), v("W11(O) Diesel MT", DT), v("W11(O) AWD AT", DA),
  ], true),
  car("SUV", "Mahindra", "XUV700", [
    v("MX Petrol MT", PT), v("AX3 Petrol MT", PT), v("AX5 Petrol MT", PT), v("AX5 Diesel MT", DT), v("AX7 Petrol AT", PA), v("AX7 Diesel AT", DA), v("AX7 L Diesel AT", DA), v("AX7 L AWD Diesel AT", DA),
  ], true),
  car("MPV / MUV", "Mahindra", "Marazzo", [
    v("M2 Diesel MT", DT), v("M4+ Diesel MT", DT), v("M6+ Diesel MT", DT),
  ], true),
  car("Electric Car (EV)", "Mahindra", "BE 6", [
    v("Pack One 59 kWh EV", EV), v("Pack Two 59 kWh EV", EV), v("Pack Three 79 kWh EV", EV),
  ], true),
  car("Electric Car (EV)", "Mahindra", "XEV 9e", [
    v("Pack One 59 kWh EV", EV), v("Pack Two 59 kWh EV", EV), v("Pack Three 79 kWh EV", EV),
  ], true),

  // Kia
  car("Compact SUV", "Kia", "Sonet", [
    v("HTE Petrol MT", PT), v("HTK Petrol MT", PT), v("HTK+ iMT", PI), v("HTX Turbo iMT", PI), v("GTX+ Turbo DCT", PA), v("X-Line Turbo DCT", PA), v("HTX Diesel AT", DA), v("GTX+ Diesel AT", DA),
  ]),
  car("Compact SUV", "Kia", "Syros", [
    v("HTK Turbo MT", PT), v("HTX Turbo DCT", PA), v("HTX+ Diesel AT", DA),
  ]),
  car("SUV", "Kia", "Seltos", [
    v("HTE Petrol MT", PT), v("HTK+ Petrol MT", PT), v("HTX Petrol MT", PT), v("HTX IVT CVT", PA), v("GTX+ Turbo DCT", PA), v("X-Line Turbo DCT", PA), v("HTX Diesel AT", DA), v("GTX+ Diesel AT", DA),
  ]),
  car("MPV / MUV", "Kia", "Carens", [
    v("Premium Petrol MT", PT), v("Prestige Petrol MT", PT), v("Prestige+ Turbo iMT", PI), v("Luxury+ Turbo DCT", PA), v("Luxury+ Diesel AT", DA),
  ]),
  car("MPV / MUV", "Kia", "Carnival", [
    v("Prestige Diesel AT", DA), v("Limousine+ Diesel AT", DA),
  ]),
  car("Electric Car (EV)", "Kia", "EV6", [
    v("GT-Line RWD EV", EV), v("GT-Line AWD EV", EV),
  ]),

  // Honda
  car("Hatchback", "Honda", "Brio", [
    v("E MT", PT), v("S MT", PT), v("V MT", PT), v("VX MT", PT), v("VX AT", PA),
  ]),
  car("Hatchback", "Honda", "Jazz", [
    v("V Petrol MT", PT), v("VX Petrol MT", PT), v("V CVT AT", PA), v("ZX CVT AT", PA), v("VX Diesel MT", DT),
  ]),
  car("Compact SUV", "Honda", "WR-V", [
    v("SV Petrol MT", PT), v("VX Petrol MT", PT), v("SV Diesel MT", DT), v("VX Diesel MT", DT),
  ]),
  car("Sedan", "Honda", "Amaze", [
    v("E Petrol MT", PT), v("S Petrol MT", PT), v("V Petrol MT", PT), v("VX Petrol MT", PT), v("S CVT AT", PA), v("VX CVT AT", PA), v("VX Diesel MT", DT),
  ]),
  car("Sedan", "Honda", "City", [
    v("SV Petrol MT", PT), v("V Petrol MT", PT), v("VX Petrol MT", PT), v("ZX Petrol MT", PT), v("V CVT AT", PA), v("VX CVT AT", PA), v("ZX CVT AT", PA), v("VX Diesel MT", DT),
  ]),
  car("Sedan", "Honda", "City e:HEV", [
    v("V Hybrid eCVT", HY), v("ZX Hybrid eCVT", HY),
  ]),
  car("Sedan", "Honda", "Civic", [
    v("V Petrol CVT", PA), v("VX Petrol CVT", PA), v("ZX Petrol CVT", PA), v("ZX Diesel MT", DT),
  ]),
  car("SUV", "Honda", "Elevate", [
    v("SV Petrol MT", PT), v("V Petrol MT", PT), v("VX Petrol MT", PT), v("ZX Petrol MT", PT), v("V CVT AT", PA), v("VX CVT AT", PA), v("ZX CVT AT", PA),
  ]),
  car("SUV", "Honda", "CR-V", [
    v("2.0 Petrol AT", PA), v("2.4 AWD Petrol AT", PA), v("1.6 Diesel AT", DA),
  ]),
  car("MPV / MUV", "Honda", "BR-V", [
    v("S Petrol MT", PT), v("V Petrol MT", PT), v("VX Petrol MT", PT), v("V CVT AT", PA), v("VX Diesel MT", DT),
  ]),

  // Toyota
  car("Hatchback", "Toyota", "Glanza", [
    v("E Petrol MT", PT), v("S Petrol MT", PT), v("G Petrol MT", PT), v("V Petrol MT", PT), v("S AMT", PA), v("V AMT", PA), v("G CNG", CN),
  ]),
  car("Hatchback", "Toyota", "Etios Liva", [
    v("G Petrol MT", PT), v("V Petrol MT", PT), v("GD Diesel MT", DT), v("VD Diesel MT", DT),
  ]),
  car("Sedan", "Toyota", "Etios", [
    v("G Petrol MT", PT), v("V Petrol MT", PT), v("GD Diesel MT", DT), v("VX Diesel MT", DT),
  ]),
  car("Sedan", "Toyota", "Yaris", [
    v("J Petrol MT", PT), v("G Petrol MT", PT), v("V Petrol CVT", PA), v("VX Petrol CVT", PA),
  ]),
  car("Sedan", "Toyota", "Corolla Altis", [
    v("G Petrol MT", PT), v("VL Petrol CVT", PA), v("GL Diesel MT", DT),
  ]),
  car("Sedan", "Toyota", "Camry", [
    v("Hybrid eCVT", HY),
  ]),
  car("Compact SUV", "Toyota", "Urban Cruiser Taisor", [
    v("E Petrol MT", PT), v("S+ Petrol AMT", PA), v("G Turbo MT", PT), v("V Turbo AT", PA), v("E CNG", CN),
  ]),
  car("SUV", "Toyota", "Urban Cruiser Hyryder", [
    v("E NeoDrive MT", PT), v("S NeoDrive MT", PT), v("G NeoDrive AT", PA), v("V Hybrid eCVT", HY), v("G Hybrid eCVT", HY), v("S CNG", CN),
  ]),
  car("MPV / MUV", "Toyota", "Rumion", [
    v("S Petrol MT", PT), v("G Petrol MT", PT), v("V Petrol AT", PA), v("S CNG", CN),
  ]),
  car("MPV / MUV", "Toyota", "Innova", [
    v("G 7-Str Diesel MT", DT), v("GX 8-Str Diesel MT", DT), v("VX 7-Str Diesel MT", DT), v("ZX Diesel MT", DT),
  ]),
  car("MPV / MUV", "Toyota", "Innova Crysta", [
    v("GX 7-Str Diesel MT", DT), v("GX 8-Str Diesel MT", DT), v("VX 7-Str Diesel MT", DT), v("ZX 7-Str Diesel MT", DT), v("ZX 7-Str Diesel AT", DA),
  ]),
  car("MPV / MUV", "Toyota", "Innova Hycross", [
    v("GX Petrol CVT", PA), v("VX Hybrid eCVT", HY), v("ZX Hybrid eCVT", HY), v("ZX(O) Hybrid eCVT", HY),
  ]),
  car("SUV", "Toyota", "Fortuner", [
    v("4x2 Petrol AT", PA), v("4x2 Diesel MT", DT), v("4x2 Diesel AT", DA), v("4x4 Diesel MT", DT), v("4x4 Diesel AT", DA), v("Legender 4x2 AT", DA), v("Legender 4x4 AT", DA),
  ]),
  car("SUV", "Toyota", "Hilux", [
    v("STD 4x4 Diesel MT", DT), v("High 4x4 Diesel MT", DT), v("High 4x4 Diesel AT", DA),
  ]),

  // Volkswagen
  car("Hatchback", "Volkswagen", "Polo", [
    v("Trendline 1.0 MT", PT), v("Comfortline 1.0 MT", PT), v("Highline+ 1.0 TSI MT", PT), v("Highline+ 1.0 TSI AT", PA), v("GT TSI AT", PA), v("GT TDI Diesel MT", DT),
  ]),
  car("Sedan", "Volkswagen", "Ameo", [
    v("Trendline Petrol MT", PT), v("Comfortline Petrol MT", PT), v("Highline+ Diesel DSG", DA),
  ]),
  car("Sedan", "Volkswagen", "Vento", [
    v("Comfortline Petrol MT", PT), v("Highline 1.0 TSI MT", PT), v("Highline+ 1.0 TSI AT", PA), v("Highline Diesel DSG", DA),
  ]),
  car("Sedan", "Volkswagen", "Virtus", [
    v("Comfortline 1.0 TSI MT", PT), v("Highline 1.0 TSI MT", PT), v("Highline 1.0 TSI AT", PA), v("Topline 1.0 TSI AT", PA), v("GT 1.5 TSI DSG", PA), v("GT Plus Edge DSG", PA),
  ]),
  car("SUV", "Volkswagen", "Taigun", [
    v("Comfortline 1.0 TSI MT", PT), v("Highline 1.0 TSI MT", PT), v("Highline 1.0 TSI AT", PA), v("Topline 1.0 TSI AT", PA), v("GT Plus 1.5 TSI DSG", PA),
  ]),
  car("SUV", "Volkswagen", "Tiguan", [
    v("Elegance 2.0 TSI DSG", PA),
  ]),

  // Skoda
  car("Hatchback", "Skoda", "Fabia", [
    v("Active 1.2 Petrol MT", PT), v("Ambition 1.2 Petrol MT", PT), v("Elegance Diesel MT", DT),
  ]),
  car("Sedan", "Skoda", "Rapid", [
    v("Rider 1.0 TSI MT", PT), v("Ambition 1.0 TSI MT", PT), v("Style 1.0 TSI AT", PA), v("Monte Carlo TSI AT", PA),
  ]),
  car("Sedan", "Skoda", "Slavia", [
    v("Classic 1.0 TSI MT", PT), v("Signature 1.0 TSI MT", PT), v("Signature 1.0 TSI AT", PA), v("Prestige 1.0 TSI AT", PA), v("Prestige 1.5 TSI DSG", PA),
  ]),
  car("Compact SUV", "Skoda", "Kylaq", [
    v("Classic 1.0 TSI MT", PT), v("Signature 1.0 TSI MT", PT), v("Signature+ 1.0 TSI AT", PA), v("Prestige 1.0 TSI AT", PA),
  ]),
  car("SUV", "Skoda", "Kushaq", [
    v("Classic 1.0 TSI MT", PT), v("Signature 1.0 TSI MT", PT), v("Signature 1.0 TSI AT", PA), v("Prestige 1.0 TSI AT", PA), v("Monte Carlo 1.5 TSI DSG", PA),
  ]),
  car("Sedan", "Skoda", "Octavia", [
    v("Style 2.0 TSI DSG", PA), v("L&K 2.0 TSI DSG", PA), v("Style Diesel DSG", DA),
  ]),
  car("Sedan", "Skoda", "Superb", [
    v("Sportline 2.0 TSI DSG", PA), v("L&K 2.0 TSI DSG", PA),
  ]),
  car("SUV", "Skoda", "Kodiaq", [
    v("Style 2.0 TSI DSG", PA), v("L&K 2.0 TSI DSG", PA),
  ]),

  // MG Motor
  car("Electric Car (EV)", "MG Motor", "Comet EV", [
    v("Executive EV", EV), v("Excite EV", EV), v("Exclusive FC EV", EV),
  ]),
  car("Electric Car (EV)", "MG Motor", "Windsor EV", [
    v("Excite 38 kWh EV", EV), v("Exclusive 38 kWh EV", EV), v("Essence 38 kWh EV", EV),
  ]),
  car("Electric Car (EV)", "MG Motor", "ZS EV", [
    v("Executive EV", EV), v("Excite Pro EV", EV), v("Exclusive Plus EV", EV), v("Essence EV", EV),
  ]),
  car("SUV", "MG Motor", "Astor", [
    v("Sprint Petrol MT", PT), v("Shine Petrol MT", PT), v("Select CVT AT", PA), v("Sharp Pro CVT AT", PA), v("Savvy Pro Turbo AT", PA),
  ]),
  car("SUV", "MG Motor", "Hector", [
    v("Style Petrol MT", PT), v("Shine Pro Petrol MT", PT), v("Sharp Pro CVT AT", PA), v("Savvy Pro CVT AT", PA), v("Sharp Pro Diesel MT", DT),
  ]),
  car("SUV", "MG Motor", "Hector Plus", [
    v("Sharp Pro 6-Str CVT", PA), v("Savvy Pro 7-Str CVT", PA), v("Sharp Pro 6-Str Diesel MT", DT),
  ]),
  car("SUV", "MG Motor", "Gloster", [
    v("Sharp 4x2 Diesel AT", DA), v("Savvy 4x4 Diesel AT", DA),
  ]),

  // Renault, Nissan, Citroen, Jeep
  car("Hatchback", "Renault", "Kwid", [
    v("RXE 1.0 MT", PT), v("RXL(O) 1.0 MT", PT), v("RXT 1.0 MT", PT), v("Climber 1.0 AMT", PA),
  ]),
  car("MPV / MUV", "Renault", "Triber", [
    v("RXE Petrol MT", PT), v("RXL Petrol MT", PT), v("RXT Petrol MT", PT), v("RXZ Petrol MT", PT), v("RXZ AMT", PA),
  ]),
  car("Compact SUV", "Renault", "Kiger", [
    v("RXE Petrol MT", PT), v("RXL Petrol MT", PT), v("RXT(O) Turbo CVT", PA), v("RXZ Turbo CVT", PA),
  ]),
  car("SUV", "Renault", "Duster", [
    v("RXE Petrol MT", PT), v("RXS Petrol MT", PT), v("RXZ 1.3 Turbo CVT", PA), v("85PS RXZ Diesel MT", DT), v("110PS AWD Diesel MT", DT),
  ]),
  car("Compact SUV", "Nissan", "Magnite", [
    v("Visia Petrol MT", PT), v("Acenta Petrol MT", PT), v("N-Connecta Petrol MT", PT), v("Tekna Turbo CVT", PA), v("Tekna+ Turbo CVT", PA),
  ]),
  car("SUV", "Nissan", "Kicks", [
    v("XL Petrol MT", PT), v("XV Turbo MT", PT), v("XV Premium Turbo CVT", PA),
  ]),
  car("Hatchback", "Nissan", "Micra", [
    v("XL Petrol MT", PT), v("XV Petrol CVT", PA), v("XV Diesel MT", DT),
  ]),
  car("Sedan", "Nissan", "Sunny", [
    v("XL Petrol MT", PT), v("XV CVT AT", PA), v("XV Diesel MT", DT),
  ]),
  car("Hatchback", "Citroën", "C3", [
    v("Live Petrol MT", PT), v("Feel Petrol MT", PT), v("Shine Turbo MT", PT), v("Shine Turbo AT", PA),
  ]),
  car("Electric Car (EV)", "Citroën", "eC3", [
    v("Live EV", EV), v("Feel EV", EV), v("Shine EV", EV),
  ]),
  car("SUV", "Citroën", "Basalt", [
    v("You Petrol MT", PT), v("Plus Turbo MT", PT), v("Max Turbo AT", PA),
  ]),
  car("SUV", "Citroën", "C3 Aircross", [
    v("Plus 5-Str Turbo MT", PT), v("Max 7-Str Turbo AT", PA),
  ]),
  car("SUV", "Jeep", "Compass", [
    v("Sport Diesel MT", DT), v("Longitude Diesel MT", DT), v("Limited(O) Diesel AT", DA), v("Model S 4x4 Diesel AT", DA),
  ]),
  car("SUV", "Jeep", "Meridian", [
    v("Longitude Plus Diesel AT", DA), v("Limited(O) Diesel AT", DA), v("Overland 4x4 Diesel AT", DA),
  ]),

  // Discontinued High-Volume Used Brands in India (Ford, Chevrolet, Datsun, Fiat)
  car("Hatchback", "Ford", "Figo", [
    v("Ambiente Petrol MT", PT), v("Titanium Petrol MT", PT), v("Titanium Diesel MT", DT), v("Titanium Blu AT", PA),
  ]),
  car("Sedan", "Ford", "Aspire", [
    v("Trend Petrol MT", PT), v("Titanium Petrol MT", PT), v("Titanium+ Diesel MT", DT),
  ]),
  car("Compact SUV", "Ford", "EcoSport", [
    v("Ambiente Petrol MT", PT), v("Trend Petrol MT", PT), v("Titanium Petrol MT", PT), v("Titanium+ Petrol AT", PA), v("Sports Diesel MT", DT), v("Titanium+ Diesel MT", DT),
  ]),
  car("SUV", "Ford", "Endeavour", [
    v("Titanium 4x2 Diesel AT", DA), v("Titanium+ 4x2 Diesel AT", DA), v("Titanium+ 4x4 Diesel AT", DA), v("Sport 4x4 Diesel AT", DA),
  ]),
  car("Hatchback", "Chevrolet", "Beat", [
    v("PS Petrol MT", PT), v("LS Petrol MT", PT), v("LT Diesel MT", DT),
  ]),
  car("Sedan", "Chevrolet", "Cruze", [
    v("LT Diesel MT", DT), v("LTZ Diesel MT", DT), v("LTZ Diesel AT", DA),
  ]),
  car("Hatchback", "Datsun", "redi-GO", [
    v("D Petrol MT", PT), v("A Petrol MT", PT), v("T(O) 1.0 AMT", PA),
  ]),
  car("Hatchback", "Datsun", "GO", [
    v("D Petrol MT", PT), v("A Petrol MT", PT), v("T(O) CVT AT", PA),
  ]),
  car("Hatchback", "Fiat", "Punto", [
    v("Active Petrol MT", PT), v("Dynamic Diesel MT", DT), v("Emotion Diesel MT", DT),
  ]),
  car("SUV", "Force Motors", "Gurkha", [
    v("3-Door 4x4 Diesel MT", DT), v("5-Door 4x4 Diesel MT", DT),
  ], true),
  car("SUV", "Isuzu", "D-Max V-Cross", [
    v("Hi-Lander Diesel MT", DT), v("Z 4x4 Diesel MT", DT), v("Z Prestige 4x4 Diesel AT", DA),
  ]),

  // Luxury & EV Brands
  car("Sedan", "BMW", "3 Series", [
    v("330Li M Sport Petrol AT", PA), v("320Ld Luxury Line Diesel AT", DA), v("M340i xDrive AT", PA),
  ]),
  car("Sedan", "BMW", "5 Series", [
    v("530Li M Sport Petrol AT", PA), v("520d M Sport Diesel AT", DA),
  ]),
  car("Luxury / Coupe", "BMW", "X1", [
    v("sDrive18i M Sport Petrol AT", PA), v("sDrive18d M Sport Diesel AT", DA),
  ]),
  car("Luxury / Coupe", "BMW", "X3", [
    v("xDrive20d M Sport Diesel AT", DA), v("xDrive30i M Sport Petrol AT", PA),
  ]),
  car("Luxury / Coupe", "BMW", "X5", [
    v("xDrive40i M Sport Petrol AT", PA), v("xDrive30d M Sport Diesel AT", DA),
  ]),
  car("Sedan", "Mercedes-Benz", "C-Class", [
    v("C200 Progressive Petrol AT", PA), v("C220d Avantgarde Diesel AT", DA), v("C300 AMG Line Petrol AT", PA),
  ]),
  car("Sedan", "Mercedes-Benz", "E-Class", [
    v("E200 Exclusive Petrol AT", PA), v("E220d Exclusive Diesel AT", DA),
  ]),
  car("Luxury / Coupe", "Mercedes-Benz", "GLA", [
    v("200 Progressive Petrol AT", PA), v("220d AMG Line Diesel AT", DA),
  ]),
  car("Luxury / Coupe", "Mercedes-Benz", "GLC", [
    v("300 4MATIC Petrol AT", PA), v("220d 4MATIC Diesel AT", DA),
  ]),
  car("Sedan", "Audi", "A4", [
    v("Premium Plus 40 TFSI AT", PA), v("Technology 40 TFSI AT", PA),
  ]),
  car("Sedan", "Audi", "A6", [
    v("Premium Plus 45 TFSI AT", PA), v("Technology 45 TFSI AT", PA),
  ]),
  car("Luxury / Coupe", "Audi", "Q3", [
    v("Premium Plus 40 TFSI Quattro", PA), v("Technology 40 TFSI Quattro", PA),
  ]),
  car("Luxury / Coupe", "Audi", "Q5", [
    v("Premium Plus 45 TFSI Quattro", PA), v("Technology 45 TFSI Quattro", PA),
  ]),
  car("Electric Car (EV)", "Volvo", "XC40 Recharge", [
    v("Single Motor Plus EV", EV), v("Twin Motor Ultimate EV", EV),
  ]),
  car("Luxury / Coupe", "Volvo", "XC60", [
    v("B5 Ultimate Petrol AWD", PA),
  ]),
  car("Electric Car (EV)", "BYD", "Atto 3", [
    v("Dynamic 49.9 kWh EV", EV), v("Premium 60.5 kWh EV", EV), v("Superior 60.5 kWh EV", EV),
  ]),
  car("Electric Car (EV)", "BYD", "Seal", [
    v("Dynamic EV", EV), v("Premium EV", EV), v("Performance AWD EV", EV),
  ]),

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. MOTORCYCLES (~18 Brands, 80+ Models)
  // ═══════════════════════════════════════════════════════════════════════════

  // Hero MotoCorp
  bike("Commuter", "Hero", "Splendor Plus", ["Drum Kick", "Self Alloy", "i3S XTEC", "XTEC 2.0"], true),
  bike("Commuter", "Hero", "HF Deluxe", ["Kick Drum", "Self Drum", "i3S Alloy"], true),
  bike("Commuter", "Hero", "Passion Pro", ["Drum", "Disc", "XTEC"], true),
  bike("Commuter", "Hero", "Super Splendor", ["Drum", "Disc", "XTEC"], true),
  bike("Commuter", "Hero", "Glamour", ["Drum", "Disc", "XTEC"], true),
  bike("Street / Sports", "Hero", "Xtreme 125R", ["IBS", "Single Channel ABS"], true),
  bike("Street / Sports", "Hero", "Xtreme 160R", ["Standard Disc", "4V Connected", "4V Pro USD"], true),
  bike("Street / Sports", "Hero", "Karizma XMR", ["Standard Dual ABS"], true),
  bike("Adventure / Touring", "Hero", "Xpulse 200 4V", ["Standard", "Pro Rally Edition"], true),
  bike("Cruiser", "Hero", "Mavrick 440", ["Base", "Mid", "Top"], true),

  // Honda Two-Wheelers
  bike("Commuter", "Honda", "Shine 100", ["Standard"], false),
  bike("Commuter", "Honda", "Shine 125", ["Drum", "Disc"], false),
  bike("Commuter", "Honda", "SP 125", ["Drum", "Disc"], false),
  bike("Commuter", "Honda", "Livo", ["Drum", "Disc"], false),
  bike("Commuter", "Honda", "Unicorn", ["Standard Single ABS"], false),
  bike("Street / Sports", "Honda", "SP 160", ["Single Disc", "Double Disc"], false),
  bike("Street / Sports", "Honda", "Hornet 2.0", ["Standard ABS", "Repsol Edition"], false),
  bike("Adventure / Touring", "Honda", "CB200X", ["Standard"], false),
  bike("Street / Sports", "Honda", "CB300F", ["Deluxe Pro", "Flex-Fuel"], false),
  bike("Street / Sports", "Honda", "CB300R", ["Standard Dual ABS"], false),
  bike("Cruiser", "Honda", "H'ness CB350", ["DLX", "DLX Pro", "Chrome"], false),
  bike("Cruiser", "Honda", "CB350RS", ["DLX", "DLX Pro Dual-Tone"], false),

  // Bajaj
  bike("Commuter", "Bajaj", "Platina 100", ["ES Drum"], true),
  bike("Commuter", "Bajaj", "Platina 110", ["Drum", "ABS"], true),
  bike("Commuter", "Bajaj", "CT 110X", ["Standard"], true),
  bike("Commuter", "Bajaj", "Freedom 125 CNG", ["Drum", "Drum LED", "Disc LED"], true),
  bike("Street / Sports", "Bajaj", "Pulsar 125", ["Neon", "Carbon Fibre Split Seat"], true),
  bike("Street / Sports", "Bajaj", "Pulsar N125", ["LED Disc", "LED Disc BT"], true),
  bike("Street / Sports", "Bajaj", "Pulsar 150", ["Single Disc", "Twin Disc"], true),
  bike("Street / Sports", "Bajaj", "Pulsar N160", ["Single Channel ABS", "Dual Channel ABS", "USD"], true),
  bike("Street / Sports", "Bajaj", "Pulsar NS160", ["Dual Channel ABS USD"], true),
  bike("Street / Sports", "Bajaj", "Pulsar NS200", ["Dual Channel ABS USD"], true),
  bike("Street / Sports", "Bajaj", "Pulsar N250", ["Dual Channel ABS"], true),
  bike("Street / Sports", "Bajaj", "Pulsar RS200", ["Dual Channel ABS"], true),
  bike("Street / Sports", "Bajaj", "Pulsar NS400Z", ["Standard"], true),
  bike("Adventure / Touring", "Bajaj", "Dominar 250", ["Dual Channel ABS"], true),
  bike("Adventure / Touring", "Bajaj", "Dominar 400", ["Touring Accessories Dual ABS"], true),
  bike("Cruiser", "Bajaj", "Avenger Street 160", ["Standard ABS"], true),
  bike("Cruiser", "Bajaj", "Avenger Cruise 220", ["Standard ABS"], true),

  // TVS
  bike("Moped", "TVS", "XL100", ["Heavy Duty", "Comfort i-Touchstart"], true),
  bike("Commuter", "TVS", "Sport", ["Kick Alloy", "Self Alloy"], true),
  bike("Commuter", "TVS", "Radeon", ["Base", "Digi Drum", "Digi Disc"], true),
  bike("Commuter", "TVS", "Star City+", ["Drum", "Disc"], true),
  bike("Street / Sports", "TVS", "Raider 125", ["Drum", "Disc", "Split Seat", "SX TFT"], true),
  bike("Street / Sports", "TVS", "Apache RTR 160", ["Drum", "Disc", "Racing Edition"], true),
  bike("Street / Sports", "TVS", "Apache RTR 160 4V", ["Drum", "Disc", "Special Edition USD"], true),
  bike("Street / Sports", "TVS", "Apache RTR 180", ["Standard BT"], true),
  bike("Street / Sports", "TVS", "Apache RTR 200 4V", ["Single ABS", "Dual Channel ABS"], true),
  bike("Street / Sports", "TVS", "Apache RR 310", ["Standard", "Built-To-Order"], true),
  bike("Street / Sports", "TVS", "Apache RTR 310", ["Arsenal Black", "Fury Yellow"], true),
  bike("Cruiser", "TVS", "Ronin", ["SS Single ABS", "DS", "TD Dual ABS"], true),

  // Royal Enfield
  bike("Cruiser", "Royal Enfield", "Hunter 350", ["Retro Factory", "Dapper", "Rebel"], true),
  bike("Cruiser", "Royal Enfield", "Classic 350", ["Redditch", "Halcyon", "Signals", "Dark", "Chrome"], true),
  bike("Cruiser", "Royal Enfield", "Bullet 350", ["Military", "Standard", "Black Gold"], true),
  bike("Cruiser", "Royal Enfield", "Meteor 350", ["Fireball", "Stellar", "Aurora", "Supernova"], true),
  bike("Cruiser", "Royal Enfield", "Thunderbird 350X", ["ABS", "Standard"], true),
  bike("Adventure / Touring", "Royal Enfield", "Himalayan 411", ["Standard", "Dual Tone"], true),
  bike("Adventure / Touring", "Royal Enfield", "Himalayan 450", ["Base", "Pass", "Summit"], true),
  bike("Adventure / Touring", "Royal Enfield", "Scram 411", ["Standard"], true),
  bike("Street / Sports", "Royal Enfield", "Guerrilla 450", ["Analogue", "Dash", "Flash"], true),
  bike("Cruiser", "Royal Enfield", "Interceptor 650", ["Standard", "Custom", "Alloy"], true),
  bike("Street / Sports", "Royal Enfield", "Continental GT 650", ["Standard", "Custom", "Mr Clean"], true),
  bike("Cruiser", "Royal Enfield", "Super Meteor 650", ["Astral", "Interstellar", "Celestial"], true),
  bike("Cruiser", "Royal Enfield", "Shotgun 650", ["Sheet Metal Grey", "Plasma Blue"], true),

  // Yamaha, Suzuki, KTM, Jawa, Yezdi, Triumph, Harley, Kawasaki, BMW, Husqvarna, EVs
  bike("Street / Sports", "Yamaha", "FZ-S Fi", ["V3 Standard", "V4 Deluxe"], false),
  bike("Cruiser", "Yamaha", "FZ-X", ["Standard", "Chrome"], false),
  bike("Street / Sports", "Yamaha", "MT-15", ["V2 Standard", "V2 Deluxe", "MotoGP Edition"], false),
  bike("Street / Sports", "Yamaha", "R15 V4", ["Standard", "M", "MotoGP Edition"], false),
  bike("Street / Sports", "Yamaha", "R15S", ["V3 Single Seat"], false),
  bike("Street / Sports", "Yamaha", "R3", ["Standard Dual ABS"], false),
  bike("Street / Sports", "Suzuki", "Gixxer 155", ["Standard", "Ride Connect"], false),
  bike("Street / Sports", "Suzuki", "Gixxer SF 155", ["Standard", "Ride Connect"], false),
  bike("Street / Sports", "Suzuki", "Gixxer 250", ["Standard", "Ride Connect"], false),
  bike("Street / Sports", "Suzuki", "Gixxer SF 250", ["Standard", "Flex Fuel"], false),
  bike("Adventure / Touring", "Suzuki", "V-Strom SX", ["Standard 250"], false),
  bike("Street / Sports", "KTM", "125 Duke", ["Standard"], false),
  bike("Street / Sports", "KTM", "200 Duke", ["Standard Dual ABS"], false),
  bike("Street / Sports", "KTM", "250 Duke", ["Gen 3 TFT"], false),
  bike("Street / Sports", "KTM", "390 Duke", ["Gen 3"], false),
  bike("Street / Sports", "KTM", "RC 200", ["GP Edition", "Standard"], false),
  bike("Street / Sports", "KTM", "RC 390", ["Standard", "GP Edition"], false),
  bike("Adventure / Touring", "KTM", "250 Adventure", ["Standard"], false),
  bike("Adventure / Touring", "KTM", "390 Adventure", ["Standard", "SW Spoke", "X"], false),
  bike("Cruiser", "Jawa", "Jawa 42", ["Single Channel", "Dual Channel", "FJ"], true),
  bike("Cruiser", "Jawa", "Jawa 42 Bobber", ["Standard", "Black Mirror"], true),
  bike("Cruiser", "Jawa", "Jawa 350", ["Legacy Chrome", "Obsidian"], true),
  bike("Cruiser", "Jawa", "Perak", ["Standard"], true),
  bike("Cruiser", "Yezdi", "Roadster", ["Dark", "Chrome"], true),
  bike("Adventure / Touring", "Yezdi", "Scrambler", ["Single Tone", "Dual Tone"], true),
  bike("Adventure / Touring", "Yezdi", "Adventure", ["Whiteout", "Tornado Black"], true),
  bike("Cruiser", "Triumph", "Speed 400", ["Standard"], false),
  bike("Cruiser", "Triumph", "Speed T4", ["Standard"], false),
  bike("Adventure / Touring", "Triumph", "Scrambler 400 X", ["Standard"], false),
  bike("Cruiser", "Harley-Davidson", "X440", ["Denim", "Vivid", "S"], false),
  bike("Street / Sports", "Kawasaki", "Ninja 300", ["Standard"], false),
  bike("Street / Sports", "Kawasaki", "Ninja 500", ["Standard"], false),
  bike("Street / Sports", "Kawasaki", "Z900", ["Standard"], false),
  bike("Street / Sports", "BMW Motorrad", "G 310 R", ["Standard"], false),
  bike("Adventure / Touring", "BMW Motorrad", "G 310 GS", ["Standard"], false),
  bike("Street / Sports", "BMW Motorrad", "G 310 RR", ["Standard", "Style Sport"], false),
  bike("Street / Sports", "Husqvarna", "Vitpilen 250", ["Standard"], false),
  bike("Adventure / Touring", "Husqvarna", "Svartpilen 401", ["Standard"], false),
  bike("Street / Sports", "Aprilia", "RS 457", ["Standard"], false),
  bike("Electric Motorcycle", "Revolt", "RV400", ["Standard", "BRZ"], true),
  bike("Electric Motorcycle", "Revolt", "RV1", ["Standard", "RV1+"], true),
  bike("Electric Motorcycle", "Ultraviolette", "F77 Mach 2", ["Standard", "Recon"], true),
  bike("Electric Motorcycle", "Ola Electric", "Roadster X", ["2.5 kWh", "3.5 kWh", "4.5 kWh"], true),

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. SCOOTERS (~13 Brands, 36 Models)
  // ═══════════════════════════════════════════════════════════════════════════
  scooter("Petrol Scooter", "Honda", "Activa 6G", ["Standard", "Deluxe", "H-Smart"]),
  scooter("Petrol Scooter", "Honda", "Activa 125", ["Drum", "Drum Alloy", "Disc", "H-Smart"]),
  scooter("Petrol Scooter", "Honda", "Activa 5G", ["Standard", "Deluxe"]),
  scooter("Petrol Scooter", "Honda", "Activa 4G", ["Standard"]),
  scooter("Petrol Scooter", "Honda", "Activa 3G", ["Standard"]),
  scooter("Petrol Scooter", "Honda", "Dio", ["Standard", "Deluxe", "H-Smart"]),
  scooter("Petrol Scooter", "Honda", "Dio 125", ["Standard", "Smart"]),
  scooter("Petrol Scooter", "Honda", "Grazia", ["Drum", "Disc", "Sports Edition"]),
  scooter("Petrol Scooter", "TVS", "Jupiter 110", ["Drum", "SmartXonnect Drum", "SmartXonnect Disc"], true),
  scooter("Petrol Scooter", "TVS", "Jupiter 125", ["Drum Alloy", "Disc", "SmartXonnect"], true),
  scooter("Petrol Scooter", "TVS", "NTorq 125", ["Disc", "Race Edition", "Super Squad", "Race XP", "XT"], true),
  scooter("Petrol Scooter", "TVS", "Zest 110", ["Gloss", "Matte Series"], true),
  scooter("Petrol Scooter", "Suzuki", "Access 125", ["Drum", "Disc", "Special Edition", "Ride Connect"]),
  scooter("Maxi Scooter", "Suzuki", "Burgman Street", ["Standard", "Ride Connect", "EX"]),
  scooter("Petrol Scooter", "Suzuki", "Avenis 125", ["Standard", "Race Edition"]),
  scooter("Petrol Scooter", "Hero", "Pleasure+", ["LX", "VX", "XTEC Connected"], true),
  scooter("Petrol Scooter", "Hero", "Destini 125", ["VX", "ZX", "ZX+"], true),
  scooter("Petrol Scooter", "Hero", "Maestro Edge 125", ["Drum", "Disc", "Connected"], true),
  scooter("Petrol Scooter", "Hero", "Xoom 110", ["LX", "VX", "ZX"], true),
  scooter("Petrol Scooter", "Yamaha", "Fascino 125", ["Drum", "Disc", "S Hybrid"]),
  scooter("Petrol Scooter", "Yamaha", "RayZR 125", ["Drum", "Disc", "Street Rally"]),
  scooter("Maxi Scooter", "Yamaha", "Aerox 155", ["Standard", "Version S"]),
  scooter("Petrol Scooter", "Vespa", "VXL 125", ["Standard", "Dual Tone"]),
  scooter("Petrol Scooter", "Vespa", "SXL 125", ["Standard"]),
  scooter("Petrol Scooter", "Aprilia", "SR 125", ["Standard"]),
  scooter("Maxi Scooter", "Aprilia", "SXR 160", ["Standard"]),
  scooter("Electric Scooter", "Ola Electric", "S1 Pro", ["Gen 2 4 kWh", "Gen 3 4 kWh", "Gen 3 5.3 kWh"], true),
  scooter("Electric Scooter", "Ola Electric", "S1 Air", ["3 kWh"], true),
  scooter("Electric Scooter", "Ola Electric", "S1 X", ["2 kWh", "3 kWh", "4 kWh", "S1 X+ 3 kWh"], true),
  scooter("Electric Scooter", "Ather", "450X", ["2.9 kWh", "3.7 kWh", "Pro Pack 3.7 kWh"], true),
  scooter("Electric Scooter", "Ather", "450S", ["2.9 kWh"], true),
  scooter("Electric Scooter", "Ather", "Rizta", ["S 2.9 kWh", "Z 2.9 kWh", "Z 3.7 kWh"], true),
  scooter("Electric Scooter", "TVS", "iQube", ["2.2 kWh", "3.4 kWh", "S 3.4 kWh", "ST 5.1 kWh"], true),
  scooter("Electric Scooter", "Bajaj", "Chetak", ["2903", "3201", "3501", "3502"], true),
  scooter("Electric Scooter", "Hero Vida", "Vida V1", ["V1 Plus", "V1 Pro"], true),
  scooter("Electric Scooter", "Hero Vida", "Vida V2", ["Lite", "Plus", "Pro"], true),
  scooter("Electric Scooter", "Ampere", "Nexus", ["EX", "ST"], true),
  scooter("Electric Scooter", "Ampere", "Magnus EX", ["Standard"], true),
  scooter("Electric Scooter", "Simple Energy", "Simple One", ["Standard 5 kWh", "Dot One"], true),
  scooter("Electric Scooter", "River", "Indie", ["Standard 4 kWh"], true),

  // ═══════════════════════════════════════════════════════════════════════════
  // 4. BICYCLES (~12 Brands, 28 Models)
  // ═══════════════════════════════════════════════════════════════════════════
  bicycle("MTB", "Hero", "Sprint Next", ["26T Single Speed", "26T 21-Speed", "27.5T 21-Speed"], true),
  bicycle("MTB", "Hero", "Sprint Howler", ["29T 21-Speed Disc"], true),
  bicycle("City / Gearless", "Hero", "Jet Gold", ["28T Standard"], true),
  bicycle("Electric Cycle", "Hero Lectro", "H3", ["27.5T Single Speed"], true),
  bicycle("Electric Cycle", "Hero Lectro", "C6+", ["700C 7-Speed"], true),
  bicycle("MTB", "Firefox", "Bad Attitude", ["27.5T 21-Speed", "29T 21-Speed"], true),
  bicycle("Hybrid", "Firefox", "Tarmak", ["700C 21-Speed Disc"], true),
  bicycle("Hybrid", "Firefox", "Road Runner Pro", ["700C 21-Speed"], true),
  bicycle("MTB", "Rockrider", "ST 30", ["26T 7-Speed"]),
  bicycle("MTB", "Rockrider", "ST 100", ["27.5T 21-Speed"]),
  bicycle("MTB", "Rockrider", "ST 540", ["27.5T 18-Speed Hydraulic"]),
  bicycle("Hybrid", "Riverside", "120", ["700C 8-Speed"]),
  bicycle("Hybrid", "Riverside", "500", ["700C 9-Speed Disc"]),
  bicycle("Hybrid", "Montra", "Trance Pro", ["700C 21-Speed"], true),
  bicycle("MTB", "Montra", "Madrock", ["27.5T 21-Speed"], true),
  bicycle("MTB", "Hercules", "Roadeo A75", ["26T 21-Speed Disc"], true),
  bicycle("City / Gearless", "Hercules", "Top Gear", ["26T Single Speed"], true),
  bicycle("MTB", "Ninety One", "Snow Leopard", ["29T 21-Speed Disc"], true),
  bicycle("MTB", "Ninety One", "Wolverine", ["29T 21-Speed"], true),
  bicycle("Electric Cycle", "EMotorad", "EMX", ["27.5T Dual Suspension"], true),
  bicycle("Electric Cycle", "EMotorad", "X1", ["27.5T Single Speed"], true),
  bicycle("MTB", "Trek", "Marlin 5", ["29T Hydraulic Disc"]),
  bicycle("Hybrid", "Trek", "FX 2 Disc", ["700C 18-Speed"]),
  bicycle("Hybrid", "Giant", "Escape 3", ["700C 21-Speed"]),
  bicycle("MTB", "Scott", "Aspect 950", ["29T 18-Speed Hydraulic"]),
  bicycle("Kids", "Hero", "Blast 20T", ["20T Single Speed"], true),
  bicycle("Kids", "Btwin", "500 Kids", ["16T", "20T 6-Speed"]),

  // ═══════════════════════════════════════════════════════════════════════════
  // 5. COMMERCIAL VEHICLES (~9 Brands, 24 Models)
  // ═══════════════════════════════════════════════════════════════════════════
  comm("Mini Truck", "Tata Motors", "Ace Gold", ["Petrol", "Diesel", "CNG", "EV"], true),
  comm("Pickup", "Tata Motors", "Intra V30", ["Diesel High Deck", "V50 Gold", "V20 Bi-Fuel"], true),
  comm("Pickup", "Tata Motors", "Yodha", ["1.5T Single Cab", "2.0T Single Cab", "Crew Cab 4x4"], true),
  comm("Mini Truck", "Mahindra", "Jeeto", ["Plus Petrol", "Plus Diesel", "Plus CNG"], true),
  comm("Pickup", "Mahindra", "Bolero Pik-Up", ["1.3T", "1.7T", "ExtraLong", "Maxx HD"], true),
  comm("Mini Truck", "Mahindra", "Supro", ["Profit Truck Mini", "Profit Truck Maxi CNG"], true),
  comm("E-Rickshaw", "Mahindra", "Treo", ["SFT", "HRT", "Zor Cargo"], true),
  comm("Pickup", "Ashok Leyland", "Dost", ["Lite", "Strong", "Plus"], true),
  comm("Pickup", "Ashok Leyland", "Bada Dost", ["i3", "i4", "i5"], true),
  comm("Auto / 3-Wheeler", "Bajaj", "RE Compact", ["CNG", "LPG", "Petrol", "Diesel"], true),
  comm("Auto / 3-Wheeler", "Bajaj", "Maxima", ["Z CNG", "C Cargo CNG"], true),
  comm("Auto / 3-Wheeler", "Piaggio", "Ape", ["City Plus CNG", "Auto DX Diesel", "Xtra LDX", "E-City"], false),
  comm("Tempo / Traveller", "Force Motors", "Traveller", ["3050 WB 12-Str", "3350 WB 14-Str", "4020 WB 17-Str", "Delivery Van"], true),
  comm("Tractor", "Mahindra", "575 DI XP Plus", ["47 HP 2WD"], true),
  comm("Tractor", "Mahindra", "Arjun Novo 605", ["57 HP 2WD", "57 HP 4WD"], true),
  comm("Tractor", "Swaraj", "744 FE", ["48 HP 2WD", "XT"], true),
  comm("Tractor", "John Deere", "5310", ["55 HP 2WD", "55 HP 4WD"], false),
  comm("Tractor", "Eicher", "380", ["40 HP Super DI"], true),
  comm("E-Rickshaw", "YC Electric", "Yatri Super", ["Lead Acid", "Lithium Ion"], true),

  // ═══════════════════════════════════════════════════════════════════════════
  // 6. VEHICLE PARTS & ACCESSORIES (~16 Brands)
  // ═══════════════════════════════════════════════════════════════════════════
  part("Helmets & Riding Gear", "Studds", "Thunder D4", ["M", "L", "XL"], true),
  part("Helmets & Riding Gear", "Studds", "Drifter D1", ["M", "L", "XL"], true),
  part("Helmets & Riding Gear", "Vega", "Bolt Bunny", ["M", "L", "XL"], true),
  part("Helmets & Riding Gear", "Axor", "Apex Venomous", ["M", "L", "XL"], true),
  part("Helmets & Riding Gear", "SMK", "Typhoon", ["M", "L", "XL"], true),
  part("Helmets & Riding Gear", "Steelbird", "SBA-7 Air", ["M", "L", "XL"], true),
  part("Helmets & Riding Gear", "Rynox", "Air GT 4 Jacket", ["M", "L", "XL", "XXL"], true),
  part("Tyres & Alloys", "MRF", "ZVT / Zapper", ["Car Tyre Set (4)", "Bike Tyre (Single)", "Bike Tyre Set (2)"], true),
  part("Tyres & Alloys", "CEAT", "SecuraDrive / Zoom", ["Car Tyre Set (4)", "Bike Tyre Set (2)"], true),
  part("Tyres & Alloys", "Apollo", "Alnac / Amazer", ["Car Tyre Set (4)", "Single Tyre"], true),
  part("Tyres & Alloys", "Michelin", "Primacy 4 ST", ["15-inch Set", "16-inch Set", "17-inch Set"]),
  part("Audio & Dashcams", "70mai", "Dash Cam A500S / A810", ["Front Only", "Front + Rear Dual"]),
  part("Audio & Dashcams", "Qubo", "Dashcam Pro", ["2K Front", "4K Dual"], true),
  part("Audio & Dashcams", "Pioneer", "Android Auto / CarPlay Stereo", ["6.8-inch", "9-inch"]),
  part("Audio & Dashcams", "JBL", "Car Speakers", ["Coaxial 6.5\"", "Component 6.5\"", "Subwoofer"]),
  part("Batteries & Spares", "Exide", "Car / Bike Battery", ["35Ah–45Ah Car", "55Ah–65Ah Car", "Bike 4Ah–9Ah"], true),
  part("Batteries & Spares", "Amaron", "Pro / Go Battery", ["35Ah–45Ah Car", "55Ah–65Ah Car", "Bike Battery"], true),
  part("Batteries & Spares", "Bosch", "Wiper / Filter / Brake Kit", ["Universal", "Model-Specific"]),
  part("Car Accessories", "3M", "Car Care / Mats / Sunfilm", ["Floor Mats", "Seat Covers", "Care Kit"]),
  part("Bike Accessories", "Motul", "Luggage / Chain / Lube Kit", ["Pannier / Top Box", "Crash Guard", "Fog Lights"]),
];

async function main() {
  console.log(`Starting fast batched India Vehicles catalog seed (${VEHICLES_CATALOG.length} models)...`);

  // 1. Ensure vehicle-parts-accessories supportsCatalog = true
  await prisma.catalogCategory.updateMany({
    where: { id: "vehicle-parts-accessories" },
    data: { supportsCatalog: true },
  });

  // 2. Ensure all DeviceTypes exist & cache in Map
  const uniqueDts = new Map<string, { categoryId: string; slug: string; label: string }>();
  for (const item of VEHICLES_CATALOG) {
    const slug = slugifyCatalog(item.deviceType);
    uniqueDts.set(`${item.categoryId}:${slug}`, {
      categoryId: item.categoryId,
      slug,
      label: item.deviceType,
    });
  }

  for (const entry of uniqueDts.values()) {
    await prisma.catalogDeviceType.upsert({
      where: { categoryId_slug: { categoryId: entry.categoryId, slug: entry.slug } },
      update: { label: entry.label, isActive: true },
      create: {
        categoryId: entry.categoryId,
        slug: entry.slug,
        label: entry.label,
        hasScreen: false,
        hasBattery: false,
        isActive: true,
      },
    });
  }

  const allDts = await prisma.catalogDeviceType.findMany({
    where: {
      categoryId: {
        in: [
          "cars",
          "motorcycles",
          "scooters",
          "bicycles",
          "commercial-vehicles",
          "vehicle-parts-accessories",
        ],
      },
    },
  });
  const dtMap = new Map(allDts.map((dt) => [`${dt.categoryId}:${dt.slug}`, dt.id]));

  // 3. Batch-insert missing Brands
  const brandInputs = new Map<string, { name: string; normalizedName: string; isRegional: boolean }>();
  for (const item of VEHICLES_CATALOG) {
    const norm = normalizeCatalogKey(item.brand);
    if (!brandInputs.has(norm)) {
      brandInputs.set(norm, {
        name: item.brand,
        normalizedName: norm,
        isRegional: Boolean(item.isRegional),
      });
    }
  }
  await prisma.catalogBrand.createMany({
    data: Array.from(brandInputs.values()).map((b) => ({
      name: b.name,
      normalizedName: b.normalizedName,
      isRegional: b.isRegional,
      status: "APPROVED",
      isActive: true,
    })),
    skipDuplicates: true,
  });

  const allBrands = await prisma.catalogBrand.findMany({
    select: { id: true, normalizedName: true },
  });
  const brandMap = new Map(allBrands.map((b) => [b.normalizedName, b.id]));

  // 4. Batch-insert Brand <-> DeviceType links
  const linkRows = new Map<string, { brandId: string; deviceTypeId: string }>();
  for (const item of VEHICLES_CATALOG) {
    const dtId = dtMap.get(`${item.categoryId}:${slugifyCatalog(item.deviceType)}`);
    const bId = brandMap.get(normalizeCatalogKey(item.brand));
    if (!dtId || !bId) continue;
    linkRows.set(`${bId}:${dtId}`, { brandId: bId, deviceTypeId: dtId });
  }
  await prisma.catalogBrandCategory.createMany({
    data: Array.from(linkRows.values()),
    skipDuplicates: true,
  });

  // 5. Batch-insert missing Models
  const modelData: Array<{
    deviceTypeId: string;
    brandId: string;
    name: string;
    normalizedName: string;
    defaultSpecsJson: string;
    status: string;
    isActive: boolean;
  }> = [];
  const seenModels = new Set<string>();
  for (const item of VEHICLES_CATALOG) {
    const dtId = dtMap.get(`${item.categoryId}:${slugifyCatalog(item.deviceType)}`);
    const bId = brandMap.get(normalizeCatalogKey(item.brand));
    if (!dtId || !bId) continue;
    const normModel = normalizeCatalogKey(item.model);
    const key = `${dtId}:${bId}:${normModel}`;
    if (seenModels.has(key)) continue;
    seenModels.add(key);
    modelData.push({
      deviceTypeId: dtId,
      brandId: bId,
      name: item.model,
      normalizedName: normModel,
      defaultSpecsJson: JSON.stringify(item.defaultSpecs || {}),
      status: "APPROVED",
      isActive: true,
    });
  }
  await prisma.catalogModel.createMany({
    data: modelData,
    skipDuplicates: true,
  });

  // 6. Load all Vehicle Models + existing Variants in 2 queries, then batch-insert Variants
  const vehicleDtIds = Array.from(dtMap.values());
  const allVehicleModels = await prisma.catalogModel.findMany({
    where: { deviceTypeId: { in: vehicleDtIds } },
    select: { id: true, deviceTypeId: true, brandId: true, normalizedName: true },
  });
  const modelMap = new Map(
    allVehicleModels.map((m) => [`${m.deviceTypeId}:${m.brandId}:${m.normalizedName}`, m.id])
  );

  const existingVars = await prisma.catalogVariant.findMany({
    where: { modelId: { in: allVehicleModels.map((m) => m.id) } },
    select: { modelId: true, label: true },
  });
  const existingVarKeys = new Set(
    existingVars.map((ev) => `${ev.modelId}:${ev.label.toLowerCase()}`)
  );

  const variantBatch: Array<{
    modelId: string;
    label: string;
    storage: string;
    ram: string;
    colorsJson: string;
    specsJson: string;
    isActive: boolean;
  }> = [];

  for (const item of VEHICLES_CATALOG) {
    const dtId = dtMap.get(`${item.categoryId}:${slugifyCatalog(item.deviceType)}`);
    const bId = brandMap.get(normalizeCatalogKey(item.brand));
    if (!dtId || !bId) continue;
    const mId = modelMap.get(`${dtId}:${bId}:${normalizeCatalogKey(item.model)}`);
    if (!mId) continue;
    for (const varSeed of item.variants) {
      const vKey = `${mId}:${varSeed.label.toLowerCase()}`;
      if (existingVarKeys.has(vKey)) continue;
      existingVarKeys.add(vKey);
      variantBatch.push({
        modelId: mId,
        label: varSeed.label,
        storage: varSeed.label,
        ram: "",
        colorsJson: JSON.stringify(varSeed.colors || []),
        specsJson: JSON.stringify(varSeed.specs || {}),
        isActive: true,
      });
    }
  }

  // Insert variants in chunks of 400
  for (let i = 0; i < variantBatch.length; i += 400) {
    await prisma.catalogVariant.createMany({
      data: variantBatch.slice(i, i + 400),
    });
  }

  // 7. Print summary counts for Vehicles
  const vehicleCats = [
    "cars",
    "motorcycles",
    "scooters",
    "bicycles",
    "commercial-vehicles",
    "vehicle-parts-accessories",
  ];
  for (const cid of vehicleCats) {
    const dts = await prisma.catalogDeviceType.findMany({
      where: { categoryId: cid },
      select: { id: true },
    });
    const ids = dts.map((d) => d.id);
    const [mCnt, vCnt, bCnt] = await Promise.all([
      prisma.catalogModel.count({ where: { deviceTypeId: { in: ids } } }),
      prisma.catalogVariant.count({ where: { model: { deviceTypeId: { in: ids } } } }),
      prisma.catalogBrandCategory.count({ where: { deviceTypeId: { in: ids } } }),
    ]);
    console.log(`  ${cid.padEnd(26)} types=${ids.length}  brandLinks=${bCnt}  models=${mCnt}  variants=${vCnt}`);
  }
  console.log(`Done! Added ${variantBatch.length} new vehicle variants.`);
}

main()
  .catch((e) => {
    console.error("Vehicle catalog seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
