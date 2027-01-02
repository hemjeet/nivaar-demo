/**
 * Verified 2025–2026 + Historic Discontinued India Vehicles Catalog Update
 *
 * Every model and variant listed below was verified via official manufacturer pages
 * and authoritative Indian automotive publications (Autocar India, CarDekho, CarWale,
 * ZigWheels, Team-BHP, Cars24, Spinny, NEXA, Hyundai, Nissan, VW, Renault, Mahindra).
 *
 * Unverified rumored models/trims are intentionally excluded.
 * Idempotent & batched — safe to re-run anytime on nivaar-dev.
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
  variants: VariantSeed[];
}

const CAR_COLORS = ["White", "Silver", "Grey", "Black", "Red", "Blue", "Brown / Beige"];
const BIKE_COLORS = ["Black", "Matte Black", "Red", "Blue", "White", "Silver / Grey", "Green"];

const PT = { fuelType: "Petrol", transmission: "Manual" };
const PA = { fuelType: "Petrol", transmission: "Automatic (AMT/CVT/DCT/AT)" };
const PI = { fuelType: "Petrol", transmission: "iMT" };
const DT = { fuelType: "Diesel", transmission: "Manual" };
const DA = { fuelType: "Diesel", transmission: "Automatic (AMT/CVT/DCT/AT)" };
const CN = { fuelType: "CNG", transmission: "Manual" };
const CA = { fuelType: "CNG", transmission: "Automatic (AMT/CVT/DCT/AT)" };
const LP = { fuelType: "LPG", transmission: "Manual" };
const EV = { fuelType: "Electric (EV)", transmission: "Automatic (AMT/CVT/DCT/AT)" };
const HY = { fuelType: "Hybrid", transmission: "Automatic (AMT/CVT/DCT/AT)" };

const v = (
  label: string,
  specs?: Record<string, string>,
  colors: string[] = CAR_COLORS
): VariantSeed => ({ label, colors, specs });

const car = (
  deviceType: string,
  brand: string,
  model: string,
  variants: VariantSeed[],
  isRegional = false
): ModelSeed => ({ categoryId: "cars", deviceType, brand, model, variants, isRegional });

const bike = (
  deviceType: string,
  brand: string,
  model: string,
  variants: string[],
  isRegional = false
): ModelSeed => ({
  categoryId: "motorcycles",
  deviceType,
  brand,
  model,
  variants: variants.map((label) => ({ label, colors: BIKE_COLORS })),
  isRegional,
});

const VERIFIED_2026_UPDATES: ModelSeed[] = [
  // ═══════════════════════════════════════════════════════════════════════════
  // 1. MARUTI SUZUKI — 2025–2026 Launches (Victoris, e Vitara)
  //    Sources: autocarindia.com, nexaexperience.com, cardekho.com, carwale.com, zigwheels.com
  // ═══════════════════════════════════════════════════════════════════════════
  car("SUV", "Maruti Suzuki", "Victoris", [
    v("LXi Petrol MT", PT),
    v("LXi CNG MT", CN),
    v("VXi Petrol MT", PT),
    v("VXi Petrol AT", PA),
    v("VXi CNG MT", CN),
    v("VXi Strong Hybrid eCVT", HY),
    v("ZXi Petrol MT", PT),
    v("ZXi Petrol AT", PA),
    v("ZXi (O) Petrol MT", PT),
    v("ZXi (O) Petrol AT", PA),
    v("ZXi CNG MT", CN),
    v("ZXi Strong Hybrid eCVT", HY),
    v("ZXi+ Petrol AT", PA),
    v("ZXi+ (O) Petrol AT", PA),
    v("ZXi+ Strong Hybrid eCVT", HY),
    v("ZXi+ (O) Strong Hybrid eCVT", HY),
  ], true),
  car("Electric Car (EV)", "Maruti Suzuki", "e Vitara", [
    v("Delta 49 kWh EV", EV),
    v("Zeta 61 kWh EV", EV),
    v("Alpha 61 kWh EV", EV),
    v("Alpha Dual-Tone 61 kWh EV", EV),
  ], true),

  // Maruti Suzuki — Verified Historic / Discontinued Models (high OLX resale volume)
  // Sources: spinny.com, cars24.com, overdrive.in, autoevolution.com, cartrade.com
  car("Hatchback", "Maruti Suzuki", "Maruti 800", [
    v("STD Petrol MT", PT),
    v("AC Petrol MT", PT),
    v("DX Petrol MT", PT),
    v("5-Speed Petrol MT", PT),
    v("Duo LPG", LP),
  ], true),
  car("Hatchback", "Maruti Suzuki", "Zen", [
    v("LX Petrol MT", PT),
    v("LXi Petrol MT", PT),
    v("VXi Petrol MT", PT),
    v("VXi AT", PA),
  ], true),
  car("Sedan", "Maruti Suzuki", "Esteem", [
    v("LX Petrol MT", PT),
    v("LXi Petrol MT", PT),
    v("VXi Petrol MT", PT),
  ], true),
  car("Sedan", "Maruti Suzuki", "Baleno Sedan", [
    v("LXi Petrol MT", PT),
    v("VXi Petrol MT", PT),
  ], true),
  car("Sedan", "Maruti Suzuki", "Baleno Altura", [
    v("1.6 Petrol MT", PT),
  ], true),
  car("Van", "Maruti Suzuki", "Versa", [
    v("DX Petrol MT", PT),
    v("DX2 8-Str Petrol MT", PT),
    v("SDX Petrol MT", PT),
  ], true),
  car("SUV", "Maruti Suzuki", "S-Cross", [
    v("Sigma 1.5 Petrol MT", PT),
    v("Delta 1.5 Petrol MT", PT),
    v("Zeta 1.5 Petrol MT", PT),
    v("Alpha 1.5 Petrol AT", PA),
    v("Delta 1.3 DDiS Diesel MT", DT),
    v("Zeta 1.3 DDiS Diesel MT", DT),
    v("Alpha 1.6 DDiS Diesel MT", DT),
  ], true),
  car("Sedan", "Maruti Suzuki", "Kizashi", [
    v("2.4 Petrol MT", PT),
    v("2.4 Petrol CVT", PA),
  ], true),
  car("Hatchback", "Maruti Suzuki", "Celerio X", [
    v("VXi Petrol MT", PT),
    v("VXi (O) Petrol MT", PT),
    v("ZXi Petrol MT", PT),
    v("ZXi (O) AMT", PA),
  ], true),
  car("Hatchback", "Maruti Suzuki", "Wagon R Stingray", [
    v("LXi Petrol MT", PT),
    v("VXi Petrol MT", PT),
    v("VXi (O) Petrol MT", PT),
  ], true),

  // Maruti Suzuki — Additional Verified 2024–2026 Trims on Existing Models
  car("Hatchback", "Maruti Suzuki", "Swift", [
    v("VXi (O) Petrol MT", PT),
    v("VXi (O) AGS AMT", PA),
    v("VXi S-CNG AMT", CA),
  ], true),
  car("Hatchback", "Maruti Suzuki", "Baleno", [
    v("Delta S-CNG MT", CN),
    v("Delta S-CNG AMT", CA),
    v("Zeta S-CNG AMT", CA),
    v("Alpha (O) Petrol MT", PT),
    v("Alpha (O) AGS AMT", PA),
  ], true),
  car("Sedan", "Maruti Suzuki", "Dzire", [
    v("ZXi S-CNG MT", CN),
  ], true),
  car("Compact SUV", "Maruti Suzuki", "Brezza", [
    v("VXi Petrol AT", PA),
    v("ZXi Dual-Tone Petrol MT", PT),
    v("ZXi Dual-Tone Petrol AT", PA),
    v("ZXi+ Dual-Tone Petrol AT", PA),
    v("ZXi S-CNG MT", CN),
  ], true),
  car("Compact SUV", "Maruti Suzuki", "Fronx", [
    v("Sigma S-CNG MT", CN),
    v("Delta+ Petrol MT", PT),
    v("Delta+ AGS AMT", PA),
    v("Delta+ (O) Turbo MT", PT),
    v("Alpha Dual-Tone Turbo AT", PA),
  ], true),
  car("SUV", "Maruti Suzuki", "Grand Vitara", [
    v("Zeta (O) Smart Hybrid MT", PT),
    v("Alpha AWD Smart Hybrid MT", PT),
    v("Zeta S-CNG MT", CN),
  ], true),
  car("Hatchback", "Maruti Suzuki", "Wagon R", [
    v("LXi 1.0 S-CNG MT", CN),
    v("ZXi 1.2 AGS AMT", PA),
    v("ZXi+ Dual-Tone 1.2 AGS AMT", PA),
  ], true),
  car("MPV / MUV", "Maruti Suzuki", "Ertiga", [
    v("LXi (O) Petrol MT", PT),
    v("VXi (O) Petrol MT", PT),
    v("VXi (O) Petrol AT", PA),
    v("VXi (O) S-CNG MT", CN),
    v("ZXi (O) Petrol MT", PT),
    v("ZXi (O) Petrol AT", PA),
    v("ZXi (O) S-CNG MT", CN),
  ], true),
  car("Hatchback", "Maruti Suzuki", "Alto K10", [
    v("LXi S-CNG MT", CN),
    v("VXi (O) Petrol MT", PT),
    v("VXi (O) AGS AMT", PA),
    v("VXi+ (O) Petrol MT", PT),
    v("VXi+ (O) AGS AMT", PA),
  ], true),
  car("Hatchback", "Maruti Suzuki", "S-Presso", [
    v("LXi (O) S-CNG MT", CN),
    v("VXi (O) Petrol MT", PT),
    v("VXi (O) AGS AMT", PA),
    v("VXi+ (O) Petrol MT", PT),
    v("VXi+ (O) AGS AMT", PA),
  ], true),
  car("Van", "Maruti Suzuki", "Eeco", [
    v("5-Seater Non-AC STD Petrol", PT),
    v("Cargo / Tour Panel Van", PT),
  ], true),

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. HYUNDAI — Verified 2025–2026 (Creta Electric, Creta N Line, Venue N Line)
  //    Sources: hyundai.com, autocarindia.com, cars24.com, team-bhp.com
  // ═══════════════════════════════════════════════════════════════════════════
  car("Electric Car (EV)", "Hyundai", "Creta Electric", [
    v("Executive 42 kWh EV", EV),
    v("Executive Tech 42 kWh EV", EV),
    v("Smart 51.4 kWh LR EV", EV),
    v("Smart (O) 51.4 kWh LR EV", EV),
    v("Excellence 42 kWh EV", EV),
    v("Excellence 51.4 kWh LR EV", EV),
    v("Excellence Knight 51.4 kWh LR EV", EV),
    v("Excellence Lounge 51.4 kWh LR EV", EV),
  ]),
  car("SUV", "Hyundai", "Creta N Line", [
    v("N8 1.5 Turbo Petrol MT", PT),
    v("N8 1.5 Turbo Petrol DCT", PA),
    v("N10 1.5 Turbo Petrol DCT", PA),
    v("N10 Dual-Tone Turbo DCT", PA),
  ]),
  car("Compact SUV", "Hyundai", "Venue N Line", [
    v("N6 1.0 Turbo Petrol MT", PT),
    v("N6 1.0 Turbo Petrol DCT", PA),
    v("N10 1.0 Turbo Petrol DCT", PA),
    v("N10 Dual-Tone Turbo DCT", PA),
  ]),

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. TATA MOTORS — Verified 2025–2026 (Harrier EV, Sierra, Sierra EV)
  //    Sources: cardekho.com, carwale.com, team-bhp.com, cars24.com, autocarindia.com
  // ═══════════════════════════════════════════════════════════════════════════
  car("Electric Car (EV)", "Tata Motors", "Harrier EV", [
    v("Adventure 65 kWh RWD EV", EV),
    v("Adventure S 65 kWh RWD EV", EV),
    v("Fearless+ 65 kWh RWD EV", EV),
    v("Fearless+ 75 kWh RWD EV", EV),
    v("Fearless+ QWD 75 kWh AWD EV", EV),
    v("Empowered 75 kWh RWD EV", EV),
    v("Empowered 75 kWh Stealth EV", EV),
    v("Empowered QWD 75 kWh AWD EV", EV),
    v("Empowered QWD 75 kWh Stealth EV", EV),
  ], true),
  car("SUV", "Tata Motors", "Sierra", [
    v("Smart+ Petrol MT", PT),
    v("Smart+ Diesel MT", DT),
    v("Pure Petrol MT", PT),
    v("Pure S Petrol MT", PT),
    v("Adventure Petrol MT", PT),
    v("Adventure+ Turbo Petrol AT", PA),
    v("Accomplished Petrol AT", PA),
    v("Accomplished+ Dark Diesel AT", DA),
  ], true),
  car("Electric Car (EV)", "Tata Motors", "Sierra EV", [
    v("Pure 63 kWh RWD EV", EV),
    v("Pure S 63 kWh RWD EV", EV),
    v("Adventure 63 kWh RWD EV", EV),
    v("Adventure 75 kWh RWD EV", EV),
    v("Empowered 75 kWh EV", EV),
    v("Empowered A 75 kWh AWD EV", EV),
  ], true),

  // ═══════════════════════════════════════════════════════════════════════════
  // 4. MAHINDRA — Verified 2025–2026 (XEV 9S, XUV 3XO EV, XUV 7XO)
  //    Sources: mahindra.com, autocarindia.com, cardekho.com, team-bhp.com
  // ═══════════════════════════════════════════════════════════════════════════
  car("Electric Car (EV)", "Mahindra", "XEV 9S", [
    v("Pack One 70 kWh EV", EV),
    v("Pack Two 79 kWh EV", EV),
    v("Pack Three 79 kWh EV", EV),
  ], true),
  car("Electric Car (EV)", "Mahindra", "XUV 3XO EV", [
    v("AX5 39.4 kWh EV", EV),
    v("AX7L 39.4 kWh EV", EV),
  ], true),
  car("SUV", "Mahindra", "XUV 7XO", [
    v("AX Petrol MT", PT),
    v("AX Diesel MT", DT),
    v("AX3 Petrol MT", PT),
    v("AX3 Diesel MT", DT),
    v("AX5 Petrol MT", PT),
    v("AX5 Diesel AT", DA),
    v("AX7 Petrol AT", PA),
    v("AX7 Diesel AT", DA),
    v("AX7T Petrol AT", PA),
    v("AX7T Diesel AT", DA),
    v("AX7L Petrol AT", PA),
    v("AX7L Diesel AT", DA),
    v("AX7L AWD Diesel AT", DA),
  ], true),

  // ═══════════════════════════════════════════════════════════════════════════
  // 5. KIA, MG MOTOR, VOLKSWAGEN, RENAULT, NISSAN — Verified 2025–2026
  //    Sources: autocarindia.com, mgmotor.co.in, volkswagen.co.in, renault.co.in, nissan.in
  // ═══════════════════════════════════════════════════════════════════════════
  car("MPV / MUV", "Kia", "Carens Clavis", [
    v("HTE Petrol MT", PT),
    v("HTE (O) Petrol MT", PT),
    v("HTE (EX) Petrol MT", PT),
    v("HTK+ Turbo iMT", PI),
    v("HTK+ (O) Turbo DCT", PA),
    v("HTX Petrol MT", PT),
    v("HTX (O) Diesel AT", DA),
    v("GTX Turbo DCT", PA),
    v("HTX+ Diesel AT", DA),
    v("GTX+ Turbo DCT", PA),
    v("X-Line Turbo DCT", PA),
  ]),
  car("SUV", "MG Motor", "Majestor", [
    v("Sharp 4x2 Diesel AT", DA),
    v("Savvy 4x2 Diesel AT", DA),
    v("Savvy 4x4 Diesel AT", DA),
  ]),
  car("SUV", "Volkswagen", "Tayron", [
    v("Life 5-Str 2.0 TSI DSG", PA),
    v("R-Line 7-Str 2.0 TSI DSG", PA),
  ]),
  car("SUV", "Renault", "Duster", [
    v("Authentic 1.0 Turbo MT", PT),
    v("Evolution 1.0 Turbo MT", PT),
    v("Adventure 1.3 Turbo MT", PT),
    v("Techno 1.3 Turbo DCT", PA),
    v("Techno+ 1.3 Turbo DCT", PA),
    v("Iconic 1.3 Turbo DCT", PA),
    v("Techno E-Tech Strong Hybrid", HY),
    v("Emotion E-Tech Strong Hybrid", HY),
  ]),
  car("MPV / MUV", "Nissan", "Gravite", [
    v("Visia Petrol MT", PT),
    v("Acenta Petrol MT", PT),
    v("N-Connecta Petrol MT", PT),
    v("N-Connecta EZ Shift AMT", PA),
    v("Tekna Petrol MT", PT),
    v("Tekna EZ Shift AMT", PA),
    v("Tekna Launch Edition MT", PT),
    v("Tekna Launch Edition AMT", PA),
  ]),
  car("SUV", "Nissan", "Tekton", [
    v("Visia+ T160 MT", PT),
    v("Acenta T160 MT", PT),
    v("Acenta T280 DCT", PA),
    v("N-Connecta T160 MT", PT),
    v("N-Connecta T280 MT", PT),
    v("N-Connecta T280 DCT", PA),
    v("Tekna T160 MT", PT),
    v("Tekna T280 MT", PT),
    v("Tekna T280 DCT", PA),
    v("Tekna+ T160 MT", PT),
    v("Tekna+ T280 DCT", PA),
  ]),

  // ═══════════════════════════════════════════════════════════════════════════
  // 6. TWO-WHEELERS — Verified 2026 Launches
  //    Sources: carandbike.com, bikeadvice.in
  // ═══════════════════════════════════════════════════════════════════════════
  bike("Adventure / Touring", "Royal Enfield", "Himalayan 750", ["Standard", "Touring"], true),
  bike("Street / Sports", "KTM", "RC 160", ["Standard 164.2cc"]),
  bike("Street / Sports", "Yamaha", "R2", ["Standard"]),
];

async function main() {
  console.log(`Applying verified 2025–2026 + classic Vehicles catalog updates (${VERIFIED_2026_UPDATES.length} model entries)...`);

  const allDts = await prisma.catalogDeviceType.findMany({
    where: { categoryId: { in: ["cars", "motorcycles"] } },
  });
  const dtMap = new Map(allDts.map((dt) => [`${dt.categoryId}:${dt.slug}`, dt.id]));

  // Ensure any needed DeviceTypes exist
  for (const item of VERIFIED_2026_UPDATES) {
    const slug = slugifyCatalog(item.deviceType);
    const key = `${item.categoryId}:${slug}`;
    if (!dtMap.has(key)) {
      const dt = await prisma.catalogDeviceType.upsert({
        where: { categoryId_slug: { categoryId: item.categoryId, slug } },
        update: { label: item.deviceType, isActive: true },
        create: {
          categoryId: item.categoryId,
          slug,
          label: item.deviceType,
          hasScreen: false,
          hasBattery: false,
          isActive: true,
        },
      });
      dtMap.set(key, dt.id);
    }
  }

  // Upsert/cache Brands
  const brandInputs = new Map<string, { name: string; normalizedName: string; isRegional: boolean }>();
  for (const item of VERIFIED_2026_UPDATES) {
    const norm = normalizeCatalogKey(item.brand);
    if (!brandInputs.has(norm)) {
      brandInputs.set(norm, { name: item.brand, normalizedName: norm, isRegional: Boolean(item.isRegional) });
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

  const allBrands = await prisma.catalogBrand.findMany({ select: { id: true, normalizedName: true } });
  const brandMap = new Map(allBrands.map((b) => [b.normalizedName, b.id]));

  // Link Brands <-> DeviceTypes
  const links: Array<{ brandId: string; deviceTypeId: string }> = [];
  const seenLinks = new Set<string>();
  for (const item of VERIFIED_2026_UPDATES) {
    const dtId = dtMap.get(`${item.categoryId}:${slugifyCatalog(item.deviceType)}`);
    const bId = brandMap.get(normalizeCatalogKey(item.brand));
    if (!dtId || !bId) continue;
    const k = `${bId}:${dtId}`;
    if (seenLinks.has(k)) continue;
    seenLinks.add(k);
    links.push({ brandId: bId, deviceTypeId: dtId });
  }
  await prisma.catalogBrandCategory.createMany({ data: links, skipDuplicates: true });

  // Create missing Models
  const modelBatch: Array<{
    deviceTypeId: string;
    brandId: string;
    name: string;
    normalizedName: string;
    defaultSpecsJson: string;
    status: string;
    isActive: boolean;
  }> = [];
  for (const item of VERIFIED_2026_UPDATES) {
    const dtId = dtMap.get(`${item.categoryId}:${slugifyCatalog(item.deviceType)}`);
    const bId = brandMap.get(normalizeCatalogKey(item.brand));
    if (!dtId || !bId) continue;
    modelBatch.push({
      deviceTypeId: dtId,
      brandId: bId,
      name: item.model,
      normalizedName: normalizeCatalogKey(item.model),
      defaultSpecsJson: "{}",
      status: "APPROVED",
      isActive: true,
    });
  }
  await prisma.catalogModel.createMany({ data: modelBatch, skipDuplicates: true });

  // Load models & existing variants, then batch-insert new variants
  const dtIds = Array.from(dtMap.values());
  const models = await prisma.catalogModel.findMany({
    where: { deviceTypeId: { in: dtIds } },
    select: { id: true, deviceTypeId: true, brandId: true, normalizedName: true },
  });
  const modelMap = new Map(
    models.map((m) => [`${m.deviceTypeId}:${m.brandId}:${m.normalizedName}`, m.id])
  );
  const existingVars = await prisma.catalogVariant.findMany({
    where: { modelId: { in: models.map((m) => m.id) } },
    select: { modelId: true, label: true },
  });
  const varSet = new Set(existingVars.map((x) => `${x.modelId}:${x.label.toLowerCase()}`));

  const newVars: Array<{
    modelId: string;
    label: string;
    storage: string;
    ram: string;
    colorsJson: string;
    specsJson: string;
    isActive: boolean;
  }> = [];
  for (const item of VERIFIED_2026_UPDATES) {
    const dtId = dtMap.get(`${item.categoryId}:${slugifyCatalog(item.deviceType)}`);
    const bId = brandMap.get(normalizeCatalogKey(item.brand));
    if (!dtId || !bId) continue;
    const mId = modelMap.get(`${dtId}:${bId}:${normalizeCatalogKey(item.model)}`);
    if (!mId) continue;
    for (const vs of item.variants) {
      const k = `${mId}:${vs.label.toLowerCase()}`;
      if (varSet.has(k)) continue;
      varSet.add(k);
      newVars.push({
        modelId: mId,
        label: vs.label,
        storage: vs.label,
        ram: "",
        colorsJson: JSON.stringify(vs.colors || CAR_COLORS),
        specsJson: JSON.stringify(vs.specs || {}),
        isActive: true,
      });
    }
  }

  for (let i = 0; i < newVars.length; i += 300) {
    await prisma.catalogVariant.createMany({ data: newVars.slice(i, i + 300) });
  }

  const maruti = await prisma.catalogBrand.findUnique({ where: { normalizedName: "maruti suzuki" } });
  const [marutiModels, marutiVars, totalCarModels, totalCarVars, totalMotoModels, totalMotoVars] =
    await Promise.all([
      maruti ? prisma.catalogModel.count({ where: { brandId: maruti.id } }) : 0,
      maruti ? prisma.catalogVariant.count({ where: { model: { brandId: maruti.id } } }) : 0,
      prisma.catalogModel.count({ where: { deviceType: { categoryId: "cars" } } }),
      prisma.catalogVariant.count({ where: { model: { deviceType: { categoryId: "cars" } } } }),
      prisma.catalogModel.count({ where: { deviceType: { categoryId: "motorcycles" } } }),
      prisma.catalogVariant.count({ where: { model: { deviceType: { categoryId: "motorcycles" } } } }),
    ]);

  console.log(`Added ${newVars.length} new verified variants.`);
  console.log(`Maruti Suzuki: ${marutiModels} models, ${marutiVars} variants`);
  console.log(`Total Cars: ${totalCarModels} models, ${totalCarVars} variants`);
  console.log(`Total Motorcycles: ${totalMotoModels} models, ${totalMotoVars} variants`);
}

main()
  .catch((e) => {
    console.error("Update seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
