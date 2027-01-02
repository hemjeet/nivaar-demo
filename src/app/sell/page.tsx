"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  FileText,
  LocateFixed,
  MailCheck,
  MapPin,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import {
  CATEGORIES,
  CONDITION_GRADES,
  INDIA_CITIES,
  formatINR,
  formatINRCompact,
  formatPriceWithTransaction,
  getMeetupZonesForCity,
  normalizeDetectedCity,
} from "@/lib/constants";
import { getCategoryFormMeta } from "@/lib/categoryFormMeta";
import { buildStandardizedTitle } from "@/lib/catalogUtils";
import type { RealisticPriceSuggestion } from "@/lib/pricing";
import type {
  CategoryConfigDTO,
  MarketplaceConfigDTO,
  SpecFieldConfigDTO,
  VerticalDTO,
} from "@/lib/types";
import { useApp } from "@/components/AppProvider";
import { ReconsentBanner } from "@/components/ReconsentBanner";
import { SearchableSelect } from "@/components/SearchableSelect";
import { CitySelect } from "@/components/CitySelect";
import { IconByKey } from "@/components/IconByKey";

interface CatalogBrandDTO {
  id: string;
  name: string;
  isRegional: boolean;
}

interface CatalogModelDTO {
  id: string;
  name: string;
  deviceTypeId?: string;
  deviceTypeLabel?: string;
  defaultSpecs: Record<string, string>;
  variantsCount: number;
}

interface CatalogVariantDTO {
  id: string;
  label: string;
  storage: string;
  ram: string;
  colors: string[];
  specs: Record<string, string>;
}

const OTHER_BRAND = "__other_brand__";
const OTHER_MODEL = "__other_model__";
const OTHER_VARIANT = "__other_variant__";
const OTHER_COLOR = "__other_color__";
const OTHER_SPEC = "__other_spec__";

const TX_LABELS: Record<string, string> = {
  SALE: "Sell",
  RENT: "Rent Out",
  LEASE: "Lease",
  PG: "PG / Shared",
};

const STEPS = [
  "Category",
  "Product info",
  "Specs",
  "Condition",
  "Photos & docs",
  "Price",
  "Preview",
] as const;

function resolveClientSpecFields(
  allFields: SpecFieldConfigDTO[],
  verticalId: string,
  categoryId: string
): SpecFieldConfigDTO[] {
  const map = new Map<string, SpecFieldConfigDTO>();
  for (const sf of allFields) {
    if (sf.isActive && !sf.categoryId && sf.verticalId === verticalId) {
      map.set(sf.fieldKey, sf);
    }
  }
  for (const sf of allFields) {
    if (sf.isActive && sf.categoryId === categoryId) {
      map.set(sf.fieldKey, sf);
    }
  }
  return Array.from(map.values()).sort((a, b) => a.sortOrder - b.sortOrder);
}

function computePreviewTitle(args: {
  verticalId: string;
  category: string;
  categoryLabel: string;
  brand: string;
  model: string;
  storage: string;
  ram: string;
  color: string;
  purchaseYear: number;
  locality: string;
  specs: Record<string, string>;
}): string {
  if (args.verticalId === "electronics") {
    return buildStandardizedTitle({
      category: args.category,
      brand: args.brand,
      model: args.model,
      storage: args.storage,
      ram: args.ram,
      color: args.color,
    });
  }
  if (args.verticalId === "vehicles") {
    return [args.purchaseYear || "", args.brand.trim(), args.model.trim(), args.storage.trim()]
      .filter(Boolean)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 120);
  }
  if (args.verticalId === "properties") {
    if (args.model.trim().length >= 6) return args.model.trim().slice(0, 120);
    const bhk = args.specs.bhk || args.specs.roomSharing || args.storage;
    const base = bhk ? `${bhk} ${args.categoryLabel}` : args.categoryLabel;
    return (args.locality.trim() ? `${base} in ${args.locality.trim()}` : base).slice(0, 120);
  }
  const size = args.specs.sizeOrSeating || args.storage;
  const mat = args.specs.material || "";
  const name = args.model.trim() || args.categoryLabel;
  return [
    args.brand.trim(),
    size && !name.toLowerCase().includes(size.toLowerCase()) ? size : "",
    mat && !name.toLowerCase().includes(mat.split(" / ")[0].toLowerCase())
      ? mat.split(" / ")[0]
      : "",
    name,
  ]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

export default function SellPage() {
  const router = useRouter();
  const { user, authLoading, openAuthModal, showToast } = useApp();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState<"photo" | "bill" | null>(null);
  const [error, setError] = useState("");

  // Dynamic marketplace config loaded from Supabase
  const [mktConfig, setMktConfig] = useState<MarketplaceConfigDTO>({
    verticals: [],
    categories: [],
    specFields: [],
  });
  const [configLoaded, setConfigLoaded] = useState(false);

  // Stage 1 — Vertical, Category & Sub-Type
  const [verticalId, setVerticalId] = useState<string>("electronics");
  const [category, setCategory] = useState<string>("phones");
  const [subType, setSubType] = useState<string>("Smartphone");

  // Normalized DB-driven catalog state
  const [catalogDeviceTypeId, setCatalogDeviceTypeId] = useState<string>("");
  const [catalogBrands, setCatalogBrands] = useState<CatalogBrandDTO[]>([]);
  const [loadingBrands, setLoadingBrands] = useState(false);
  const [selectedBrandId, setSelectedBrandId] = useState<string>("");
  const [catalogModels, setCatalogModels] = useState<CatalogModelDTO[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState<string>("");
  const [catalogVariants, setCatalogVariants] = useState<CatalogVariantDTO[]>([]);
  const [loadingVariants, setLoadingVariants] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");

  // Stage 2 — Product / Item Information
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [storage, setStorage] = useState("");
  const [ram, setRam] = useState("");
  const [color, setColor] = useState("");
  const [customColorMode, setCustomColorMode] = useState(false);
  const [purchaseYear, setPurchaseYear] = useState(2024);
  const [imeiMasked, setImeiMasked] = useState("");

  // Stage 3 — Dynamic Category Specifications
  const [categorySpecs, setCategorySpecs] = useState<Record<string, string>>({});
  const [customSpecKeys, setCustomSpecKeys] = useState<Record<string, boolean>>({});

  // Stage 4 — Condition & Repair History
  const [conditionGrade, setConditionGrade] = useState<string>("");
  const [screenCondition, setScreenCondition] = useState("");
  const [bodyCondition, setBodyCondition] = useState("");
  const [batteryHealth, setBatteryHealth] = useState<string>("");
  const [portsOk, setPortsOk] = useState(false);
  const [previousRepairs, setPreviousRepairs] = useState(false);
  const [defectsNote, setDefectsNote] = useState("");
  const [boxAvailable, setBoxAvailable] = useState(false);
  const [warrantyActive, setWarrantyActive] = useState(false);
  const [warrantyNote, setWarrantyNote] = useState("");

  // Stage 5 — Images & Supporting Documents
  const [photos, setPhotos] = useState<string[]>([]);
  const [billAvailable, setBillAvailable] = useState(false);
  const [billUrl, setBillUrl] = useState<string | null>(null);

  // Stage 6 — Transaction Type & Price
  const [transactionType, setTransactionType] = useState<string>("SALE");
  const [priceInr, setPriceInr] = useState<string>("");
  const [negotiable, setNegotiable] = useState(true);
  const [priceHint, setPriceHint] = useState<RealisticPriceSuggestion | null>(null);

  // Stage 7 — Preview, Location & Declaration
  const [city, setCity] = useState<string>("Delhi");
  const [customCityMode, setCustomCityMode] = useState(false);
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [locality, setLocality] = useState("");
  const [meetupZone, setMeetupZone] = useState("");
  const [description, setDescription] = useState("");
  const [endUserDeclared, setEndUserDeclared] = useState(false);

  // 1. Load viewer-scoped verticals, categories, device types & dynamic spec fields
  useEffect(() => {
    let cancelled = false;
    fetch("/api/config/marketplace", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: MarketplaceConfigDTO | null) => {
        if (cancelled || !d?.verticals?.length) return;
        setMktConfig(d);
        setConfigLoaded(true);

        const defaultVert: VerticalDTO =
          d.verticals.find((v) => v.id === verticalId) || d.verticals[0];
        if (defaultVert.id !== verticalId) setVerticalId(defaultVert.id);

        const vertCats = d.categories.filter((c) => c.verticalId === defaultVert.id);
        const initCat: CategoryConfigDTO | undefined =
          vertCats.find((c) => c.id === category) || vertCats[0];
        if (initCat) {
          setCategory(initCat.id);
          if (initCat.deviceTypes?.[0]) {
            setCatalogDeviceTypeId(initCat.deviceTypes[0].id);
            setSubType(initCat.deviceTypes[0].label);
          } else {
            setCatalogDeviceTypeId("");
            setSubType(initCat.shortLabel);
          }
        }
        if (defaultVert.transactionTypes.length > 0 && !defaultVert.transactionTypes.includes(transactionType)) {
          setTransactionType(defaultVert.transactionTypes[0]);
        }
      })
      .catch(() => setConfigLoaded(true));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.isAdmin]);

  const activeVertical = useMemo<VerticalDTO | null>(
    () => mktConfig.verticals.find((v) => v.id === verticalId) || mktConfig.verticals[0] || null,
    [mktConfig.verticals, verticalId]
  );

  const verticalCategories = useMemo<CategoryConfigDTO[]>(
    () => mktConfig.categories.filter((c) => c.verticalId === (activeVertical?.id || verticalId)),
    [mktConfig.categories, activeVertical?.id, verticalId]
  );

  const activeCategoryObj = useMemo<CategoryConfigDTO | null>(
    () => verticalCategories.find((c) => c.id === category) || verticalCategories[0] || null,
    [verticalCategories, category]
  );

  const isElectronics = verticalId === "electronics";
  const isVehicles = verticalId === "vehicles";
  const isProperties = verticalId === "properties";
  const isFurniture = verticalId === "furniture-home";
  const supportsCatalog = activeCategoryObj ? activeCategoryObj.supportsCatalog : isElectronics;
  const useCategoryFirstCatalog =
    supportsCatalog &&
    isVehicles &&
    category !== "vehicle-parts-accessories";
  const isMotorizedVehicle =
    isVehicles &&
    ["cars", "motorcycles", "scooters", "commercial-vehicles"].includes(category);
  const engineCcPlaceholder =
    category === "cars"
      ? "e.g. 1197 cc, 1498 cc, or 61 kWh EV"
      : category === "motorcycles"
        ? "e.g. 648 cc, 349 cc, 155 cc (or kWh for EV)"
        : category === "scooters"
          ? "e.g. 124 cc, 109.5 cc, or 3.7 kWh EV"
          : "e.g. 2523 cc, 1498 cc, or EV kWh";
  const supportsCondition = activeVertical
    ? activeVertical.config.supportsConditionGrade !== false
    : true;
  const supportsPriceEstimate = activeVertical ? activeVertical.supportsPriceEstimate : isElectronics;
  const minPhotos = activeVertical?.minPhotos ?? 2;
  const maxPhotos = activeVertical?.maxPhotos ?? 6;
  const maxPriceInr = activeVertical?.maxPriceInr ?? 2000000;
  const maxActiveListings = activeVertical?.maxActiveListings ?? 3;
  const allowedTx = activeVertical?.transactionTypes?.length
    ? activeVertical.transactionTypes
    : ["SALE"];
  const isRentalTx = ["RENT", "LEASE", "PG"].includes(transactionType);

  const brandLabel = (activeVertical?.config?.brandLabel as string) || "Brand";
  const modelLabel = (activeVertical?.config?.modelLabel as string) || "Model";
  const yearLabel = (activeVertical?.config?.yearLabel as string) || "Purchase Year";
  const yearMin =
    typeof activeVertical?.config?.yearMin === "number"
      ? activeVertical.config.yearMin
      : 2015;
  const currentYear = new Date().getFullYear();
  const yearOptions = useMemo(() => {
    const arr: number[] = [];
    for (let y = currentYear; y >= yearMin; y--) arr.push(y);
    return arr;
  }, [currentYear, yearMin]);

  const ownerDeclarationLabel =
    (activeVertical?.config?.ownerDeclarationLabel as string) ||
    "I confirm I am an individual owner selling my personal item — not a dealer, shop, or broker.";

  const activeCatalogDeviceType =
    activeCategoryObj?.deviceTypes.find((dt) => dt.id === catalogDeviceTypeId) ||
    activeCategoryObj?.deviceTypes.find((dt) => dt.label === subType) ||
    null;
  const activeVariant =
    catalogVariants.find((v) => v.id === selectedVariantId) || null;

  const isCustomBrand = selectedBrandId === OTHER_BRAND || !supportsCatalog;
  const isCustomModel = selectedModelId === OTHER_MODEL || isCustomBrand;
  const isCustomVariant = selectedVariantId === OTHER_VARIANT;

  const meta = getCategoryFormMeta(category);
  const formCfg = activeCategoryObj?.formConfig || {};
  const primaryLabel = (formCfg.primaryLabel as string) || meta.primaryLabel;
  const primaryPlaceholder =
    (formCfg.primaryPlaceholder as string) || meta.primaryPlaceholder;
  const functionalCheckLabel =
    (formCfg.functionalCheckLabel as string) || meta.functionalCheckLabel;
  const photoHint = (formCfg.photoHint as string) || meta.photoHint;

  const hasScreenField = isElectronics
    ? activeCatalogDeviceType
      ? activeCatalogDeviceType.hasScreen
      : meta.hasScreen && !(meta.noScreenSubTypes || []).includes(subType)
    : false;
  const hasBatteryField = isElectronics
    ? activeCatalogDeviceType
      ? activeCatalogDeviceType.hasBattery
      : meta.hasBattery
    : false;

  const specDefs = useMemo(
    () => resolveClientSpecFields(mktConfig.specFields, verticalId, category),
    [mktConfig.specFields, verticalId, category]
  );

  const requiredSpecs = specDefs.filter((f) => f.required);
  const missingSpecs = requiredSpecs
    .filter((f) => !(categorySpecs[f.fieldKey] || "").trim())
    .map((f) => f.label);
  const completedRequiredCount = requiredSpecs.length - missingSpecs.length;
  const specLabelMap = useMemo(
    () => new Map(specDefs.map((f) => [f.fieldKey, f.label])),
    [specDefs]
  );

  // 2. Load Brands whenever Device Type or Category (OLX-style Vehicles) changes
  useEffect(() => {
    if (!supportsCatalog) {
      setCatalogBrands([]);
      return;
    }
    if (!useCategoryFirstCatalog && !catalogDeviceTypeId) {
      setCatalogBrands([]);
      return;
    }
    let cancelled = false;
    setLoadingBrands(true);
    const query = useCategoryFirstCatalog
      ? `scope=brands&categoryId=${encodeURIComponent(category)}`
      : `scope=brands&deviceTypeId=${encodeURIComponent(catalogDeviceTypeId)}`;
    fetch(`/api/catalog?${query}`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : { brands: [] }))
      .then((d) => {
        if (!cancelled) setCatalogBrands(d.brands || []);
      })
      .catch(() => {
        if (!cancelled) setCatalogBrands([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingBrands(false);
      });
    return () => {
      cancelled = true;
    };
  }, [supportsCatalog, useCategoryFirstCatalog, category, catalogDeviceTypeId]);

  // 3. Load Models whenever Brand + Device Type / Category change
  useEffect(() => {
    if (
      !supportsCatalog ||
      !selectedBrandId ||
      selectedBrandId === OTHER_BRAND ||
      (!useCategoryFirstCatalog && !catalogDeviceTypeId)
    ) {
      setCatalogModels([]);
      return;
    }
    let cancelled = false;
    setLoadingModels(true);
    const query = useCategoryFirstCatalog
      ? `scope=models&categoryId=${encodeURIComponent(category)}&brandId=${encodeURIComponent(
          selectedBrandId
        )}`
      : `scope=models&deviceTypeId=${encodeURIComponent(
          catalogDeviceTypeId
        )}&brandId=${encodeURIComponent(selectedBrandId)}`;
    fetch(`/api/catalog?${query}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { models: [] }))
      .then((d) => {
        if (!cancelled) setCatalogModels(d.models || []);
      })
      .catch(() => {
        if (!cancelled) setCatalogModels([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingModels(false);
      });
    return () => {
      cancelled = true;
    };
  }, [supportsCatalog, useCategoryFirstCatalog, category, catalogDeviceTypeId, selectedBrandId]);

  // 4. Load Variants whenever Model changes
  useEffect(() => {
    if (!supportsCatalog || !selectedModelId || selectedModelId === OTHER_MODEL) {
      setCatalogVariants([]);
      return;
    }
    let cancelled = false;
    setLoadingVariants(true);
    fetch(`/api/catalog?scope=variants&modelId=${encodeURIComponent(selectedModelId)}`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : { variants: [] }))
      .then((d) => {
        if (cancelled) return;
        const vars: CatalogVariantDTO[] = d.variants || [];
        setCatalogVariants(vars);
        if (d.defaultSpecs && Object.keys(d.defaultSpecs).length > 0) {
          setCategorySpecs((prev) => ({ ...d.defaultSpecs, ...prev }));
        }
        if (vars.length === 1) {
          const v = vars[0];
          setSelectedVariantId(v.id);
          if (v.storage) setStorage(v.storage);
          setRam(v.ram || "");
          if (v.specs && Object.keys(v.specs).length > 0) {
            setCategorySpecs((prev) => ({ ...prev, ...v.specs }));
          }
          if (v.colors.length === 1) setColor(v.colors[0]);
        }
      })
      .catch(() => {
        if (!cancelled) setCatalogVariants([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingVariants(false);
      });
    return () => {
      cancelled = true;
    };
  }, [supportsCatalog, selectedModelId]);

  const resetCatalogFromBrand = () => {
    setSelectedBrandId("");
    setSelectedModelId("");
    setSelectedVariantId("");
    setCatalogModels([]);
    setCatalogVariants([]);
    setBrand("");
    setModel("");
    setStorage("");
    setRam("");
    setColor("");
    setCustomColorMode(false);
  };

  const resetCatalogFromModel = () => {
    setSelectedModelId("");
    setSelectedVariantId("");
    setCatalogVariants([]);
    setModel("");
    setStorage("");
    setRam("");
    setColor("");
    setCustomColorMode(false);
  };

  const handleVerticalChange = (nextVertId: string) => {
    const nextVert = mktConfig.verticals.find((v) => v.id === nextVertId);
    if (!nextVert) return;
    setVerticalId(nextVert.id);
    setTransactionType(nextVert.transactionTypes[0] || "SALE");
    setPhotos((prev) => prev.slice(0, nextVert.maxPhotos));
    setPriceHint(null);
    setPriceInr("");
    setConditionGrade(nextVert.config.supportsConditionGrade === false ? "Good" : "");
    setBillAvailable(false);
    setBillUrl(null);
    setImeiMasked("");
    setWarrantyActive(false);
    setBoxAvailable(false);
    setPortsOk(false);
    setPreviousRepairs(false);
    setDefectsNote("");
    setBodyCondition("");
    setBatteryHealth("");
    setCustomSpecKeys({});

    const vertCats = mktConfig.categories.filter((c) => c.verticalId === nextVert.id);
    const firstCat = vertCats[0];
    if (firstCat) {
      setCategory(firstCat.id);
      const firstDt = firstCat.deviceTypes?.[0] || null;
      setCatalogDeviceTypeId(firstDt?.id || "");
      setSubType(firstDt?.label || firstCat.shortLabel);
      resetCatalogFromBrand();
      const initialSpecs: Record<string, string> = {};
      if (firstDt?.specKey && firstDt.label) {
        initialSpecs[firstDt.specKey] = firstDt.label;
      }
      setCategorySpecs(initialSpecs);
      setScreenCondition(nextVert.id === "electronics" && firstDt?.hasScreen ? "" : "N/A (No screen)");
    }
    setError("");
  };

  const handleCategoryChange = (next: string) => {
    const dbCat = verticalCategories.find((c) => c.id === next);
    const firstDt = dbCat?.deviceTypes?.[0] || null;
    const defaultSub =
      firstDt?.label || (isElectronics ? getCategoryFormMeta(next).subTypes[0] || "" : dbCat?.shortLabel || "");
    setCategory(next);
    setSubType(defaultSub);
    setCatalogDeviceTypeId(firstDt?.id || "");
    resetCatalogFromBrand();
    setCustomSpecKeys({});
    setImeiMasked("");
    setPriceInr("");
    setConditionGrade(supportsCondition ? "" : "Good");
    setBatteryHealth("");
    setBodyCondition("");
    const initialSpecs: Record<string, string> = {};
    const specKey = firstDt?.specKey || (isElectronics ? getCategoryFormMeta(next).subTypeSpecKey : "");
    if (specKey && defaultSub) {
      initialSpecs[specKey] = defaultSub;
    }
    setCategorySpecs(initialSpecs);
    const nextHasScreen =
      isElectronics &&
      (firstDt
        ? firstDt.hasScreen
        : getCategoryFormMeta(next).hasScreen &&
          !(getCategoryFormMeta(next).noScreenSubTypes || []).includes(defaultSub));
    setScreenCondition(nextHasScreen ? "" : "N/A (No screen)");
  };

  const handleSubTypeChange = (nextSubOrId: string) => {
    const dbDt =
      activeCategoryObj?.deviceTypes.find(
        (dt) => dt.id === nextSubOrId || dt.label === nextSubOrId
      ) || null;
    const nextLabel = dbDt?.label || nextSubOrId;
    setSubType(nextLabel);
    setCatalogDeviceTypeId(dbDt?.id || "");
    resetCatalogFromBrand();
    const specKey = dbDt?.specKey || (isElectronics ? meta.subTypeSpecKey : "");
    if (specKey) {
      setCategorySpecs((prev) => ({ ...prev, [specKey]: nextLabel }));
    }
    const nextHasScreen =
      isElectronics &&
      (dbDt
        ? dbDt.hasScreen
        : meta.hasScreen && !(meta.noScreenSubTypes || []).includes(nextLabel));
    setScreenCondition(nextHasScreen ? "" : "N/A (No screen)");
  };

  const handleBrandSelect = (nextBrandId: string) => {
    setSelectedBrandId(nextBrandId);
    resetCatalogFromModel();
    if (nextBrandId === OTHER_BRAND) {
      setBrand("");
      setSelectedModelId(OTHER_MODEL);
    } else {
      const found = catalogBrands.find((b) => b.id === nextBrandId);
      setBrand(found?.name || "");
    }
  };

  const handleModelSelect = (nextModelId: string) => {
    setSelectedModelId(nextModelId);
    setSelectedVariantId("");
    setCatalogVariants([]);
    setStorage("");
    setRam("");
    setColor("");
    setCustomColorMode(false);
    if (nextModelId === OTHER_MODEL) {
      setModel("");
    } else {
      const found = catalogModels.find((m) => m.id === nextModelId);
      setModel(found?.name || "");
      if (found?.deviceTypeId) {
        setCatalogDeviceTypeId(found.deviceTypeId);
        if (found.deviceTypeLabel) setSubType(found.deviceTypeLabel);
      }
      if (found?.defaultSpecs && Object.keys(found.defaultSpecs).length > 0) {
        setCategorySpecs((prev) => ({ ...prev, ...found.defaultSpecs }));
      }
    }
  };

  const handleVariantSelect = (nextVariantId: string) => {
    setSelectedVariantId(nextVariantId);
    setColor("");
    if (nextVariantId === OTHER_VARIANT) {
      setCustomColorMode(true);
      setStorage("");
      setRam("");
      return;
    }
    setCustomColorMode(false);
    const v = catalogVariants.find((item) => item.id === nextVariantId);
    if (!v) return;
    setStorage(v.storage || v.label);
    setRam(v.ram || "");
    if (v.specs && Object.keys(v.specs).length > 0) {
      setCategorySpecs((prev) => ({ ...prev, ...v.specs }));
    }
    if (v.colors.length === 1) {
      setColor(v.colors[0]);
    }
  };

  // Price estimate only when active vertical supports it
  useEffect(() => {
    if (!supportsPriceEstimate) {
      setPriceHint(null);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const sp = new URLSearchParams({
          category,
          brand,
          model,
          purchaseYear: String(purchaseYear),
          conditionGrade: conditionGrade || "Good",
          billAvailable: String(billAvailable),
          warrantyActive: String(warrantyActive),
          previousRepairs: String(previousRepairs),
          askingPrice: String(Number(priceInr) || 0),
        });
        if (hasBatteryField && batteryHealth.trim()) {
          sp.set("batteryHealth", batteryHealth.trim());
        }
        const res = await fetch(`/api/pricing/suggest?${sp.toString()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          setPriceHint(data.suggestion || null);
        }
      } catch {}
    }, 260);
    return () => clearTimeout(t);
  }, [
    supportsPriceEstimate,
    category,
    brand,
    model,
    purchaseYear,
    conditionGrade,
    batteryHealth,
    hasBatteryField,
    billAvailable,
    warrantyActive,
    previousRepairs,
    priceInr,
  ]);

  const uploadFiles = async (files: File[], target: "photo" | "bill") => {
    if (!user) {
      openAuthModal("login");
      showToast("Log in to upload files");
      return;
    }
    if (files.length === 0) return;

    const batch =
      target === "bill"
        ? files.slice(0, 1)
        : files.slice(0, Math.max(0, maxPhotos - photos.length));
    if (target === "photo" && batch.length === 0) {
      showToast(`Maximum ${maxPhotos} photos allowed`);
      return;
    }

    setUploading(target);
    setError("");
    let uploadedCount = 0;
    try {
      for (const file of batch) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("purpose", target);
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) {
          setError(
            data.error ||
              "Upload failed. Check file type (JPG/PNG/WebP) and size (max 5 MB)."
          );
          break;
        }
        if (target === "bill") {
          setBillUrl(data.url);
          setBillAvailable(true);
          showToast("Redacted invoice attached privately");
        } else {
          setPhotos((prev) => [...prev, data.url].slice(0, maxPhotos));
          uploadedCount += 1;
        }
      }
      if (target === "photo" && uploadedCount > 0) {
        showToast(
          uploadedCount === 1 ? "Photo uploaded" : `${uploadedCount} photos uploaded`
        );
      }
    } catch {
      setError("Network error while uploading file. Please retry.");
    } finally {
      setUploading(null);
    }
  };

  const validateStep = (n: number): string | null => {
    if (n === 2) {
      if (isProperties) {
        if (model.trim().length < 6) {
          return "Please enter a descriptive property headline (min 6 characters).";
        }
        return null;
      }
      if (!isFurniture && !brand.trim()) {
        return `Please select a ${brandLabel.toLowerCase()} (or choose Other).`;
      }
      if (!model.trim()) {
        return `Please enter or select the ${modelLabel.toLowerCase()}.`;
      }
      if (isElectronics && !isCustomModel && catalogVariants.length > 0 && !selectedVariantId) {
        return "Please select a valid variant before continuing.";
      }
      if (isElectronics && !storage.trim()) {
        return `${primaryLabel} is required.`;
      }
    }
    if (n === 3 && missingSpecs.length > 0) {
      return `Please complete mandatory fields: ${missingSpecs.join(", ")}`;
    }
    if (n === 4 && supportsCondition) {
      if (!conditionGrade) return "Please select the overall condition grade.";
      if (hasScreenField && !screenCondition) return "Please select the screen condition.";
      if (isElectronics && !bodyCondition) return "Please select the exterior / body condition.";
      if (hasBatteryField && batteryHealth.trim()) {
        const bh = Number(batteryHealth);
        if (Number.isNaN(bh) || bh < 50 || bh > 100) {
          return "Battery health % must be between 50 and 100.";
        }
      }
      if (warrantyActive && !warrantyNote.trim()) {
        return "Please enter remaining warranty details.";
      }
      if (previousRepairs && !defectsNote.trim()) {
        return "Please briefly describe the disclosed repair or replaced part.";
      }
    }
    if (n === 5) {
      if (photos.length < minPhotos) {
        return `Please upload at least ${minPhotos} photos (${photos.length}/${minPhotos} added).`;
      }
    }
    if (n === 6) {
      const p = Number(priceInr);
      if (!priceInr.trim() || Number.isNaN(p) || p < 500) {
        return "Please enter a realistic asking price of at least ₹500.";
      }
      if (p > maxPriceInr) {
        return `Price cannot exceed ${formatINRCompact(maxPriceInr)} for ${activeVertical?.label || "this category"}.`;
      }
    }
    return null;
  };

  const handleJumpStep = (target: number) => {
    if (target <= step) {
      setError("");
      setStep(target);
      return;
    }
    for (let s = 1; s < target; s++) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setError(`Complete Step ${s} first: ${err}`);
        return;
      }
    }
    setError("");
    setStep(target);
  };

  const goNext = () => {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setStep((s) => Math.min(STEPS.length, s + 1));
  };

  const computedTitle = computePreviewTitle({
    verticalId,
    category,
    categoryLabel: activeCategoryObj?.label || category,
    brand,
    model,
    storage,
    ram,
    color,
    purchaseYear,
    locality,
    specs: categorySpecs,
  });

  const handlePublish = async () => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    if (!user.emailVerified) {
      router.push("/verify");
      return;
    }
    for (const s of [2, 3, 4, 5, 6]) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setError(err);
        return;
      }
    }
    if (!locality.trim()) {
      setError("Please enter your approximate locality or sector.");
      return;
    }
    if (description.trim().length < 15) {
      setError("Please add an honest description (at least 15 characters).");
      return;
    }
    if (!endUserDeclared) {
      setError("Please confirm the owner declaration before publishing.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      const finalTitle =
        computedTitle || `${brand.trim()} ${model.trim()} ${storage.trim()}`.trim();
      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verticalId,
          transactionType,
          ownerDeclaration: "INDIVIDUAL_OWNER",
          category,
          deviceType: subType,
          brand: brand.trim(),
          model: model.trim(),
          title: finalTitle,
          description: description.trim(),
          storage: storage.trim(),
          ram: isElectronics ? ram.trim() : "",
          color: isProperties ? "" : color.trim(),
          catalogDeviceTypeId: supportsCatalog ? catalogDeviceTypeId || null : null,
          catalogBrandId: supportsCatalog && !isCustomBrand ? selectedBrandId || null : null,
          catalogModelId: supportsCatalog && !isCustomModel ? selectedModelId || null : null,
          catalogVariantId: supportsCatalog && !isCustomVariant ? selectedVariantId || null : null,
          customEntry: supportsCatalog ? isCustomBrand || isCustomModel || isCustomVariant : false,
          purchaseYear,
          categorySpecs,
          priceInr: Number(priceInr),
          negotiable,
          conditionGrade: supportsCondition ? conditionGrade : "Good",
          batteryHealth:
            hasBatteryField && batteryHealth.trim() ? Number(batteryHealth) : null,
          billAvailable: isElectronics || isFurniture ? billAvailable : false,
          billUrl: isElectronics || isFurniture ? billUrl : null,
          boxAvailable: isElectronics ? boxAvailable : false,
          warrantyActive: isElectronics ? warrantyActive : false,
          warrantyNote: isElectronics && warrantyActive ? warrantyNote : "Expired",
          imeiMasked:
            isElectronics && imeiMasked.trim()
              ? `••••${imeiMasked.replace(/\s|-/g, "").slice(-4)}`
              : "",
          imeiChecked: false,
          screenCondition: hasScreenField ? screenCondition : "N/A (No screen)",
          bodyCondition: isElectronics ? bodyCondition : bodyCondition || "N/A",
          portsOk: isElectronics || isVehicles || isFurniture ? portsOk : true,
          previousRepairs: isProperties ? false : previousRepairs,
          defectsNote:
            defectsNote.trim() ||
            (previousRepairs ? "Previous repair disclosed" : "None disclosed"),
          endUserDeclared: true,
          city,
          locality: locality.trim(),
          meetupZone: meetupZone.trim(),
          photos,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not publish listing. Please review your details.");
        return;
      }
      if (data.heldForReview) {
        showToast("Submitted for moderation review before going live");
        router.push("/dashboard");
      } else {
        showToast("Listing published live!");
        router.push(`/listings/${data.listing.id}`);
      }
    } catch {
      setError("Network error while submitting listing. Your entries are saved — please retry.");
    } finally {
      setSubmitting(false);
    }
  };

  const progressPct = Math.round((step / STEPS.length) * 100);
  const multiVertical = mktConfig.verticals.length > 1;

  return (
    <div className="max-w-[880px] mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-[26px] sm:text-[30px] font-extrabold text-[#172522] tracking-tight">
            Post a Listing
          </h1>
          <p className="text-[14px] text-[#53615D] mt-0.5">
            Individual owners only · No listing fees · Max {maxActiveListings} active{" "}
            {activeVertical ? activeVertical.shortLabel.toLowerCase() : ""} posts per account.
          </p>
        </div>
        {user?.emailVerified && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold brand-pill">
            <MailCheck className="w-4 h-4" />
            Email Verified
          </span>
        )}
      </div>

      {/* Hard Verification Gate */}
      {authLoading || !configLoaded ? (
        <div className="card-surface p-8 text-center text-[13px] text-[#53615D]">
          Loading listing form...
        </div>
      ) : !user ? (
        <div className="card-surface p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#E9F1EE] text-[#124B43] flex items-center justify-center mx-auto">
            <MailCheck className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-heading text-xl font-bold text-[#172522]">
              Sign in &amp; verify your email to post
            </h2>
            <p className="text-[13px] text-[#53615D] max-w-md mx-auto leading-relaxed">
              Only email-verified individual owners can post listings on Nivaar. Log in
              or create an account to get started.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              className="brand-btn px-5 py-2.5 rounded-[10px] text-[14px]"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => openAuthModal("register")}
              className="brand-outline px-5 py-2.5 rounded-[10px] text-[14px]"
            >
              Register
            </button>
          </div>
        </div>
      ) : !user.emailVerified ? (
        <div className="card-surface p-8 text-center space-y-4 border-amber-200 bg-amber-50/40">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
            <MailCheck className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-heading text-xl font-bold text-[#172522]">
              Verify your email before posting
            </h2>
            <p className="text-[13px] text-[#4B5C57] max-w-md mx-auto leading-relaxed">
              Your account (<strong>{user.email || user.username}</strong>) is not
              email-verified yet. Complete a quick 6-digit email OTP check to unlock
              listing creation and protect Nivaar from spam.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5 pt-1">
            <Link
              href="/verify"
              className="brand-btn px-6 py-2.5 rounded-[10px] text-[14px]"
            >
              Verify Email Now →
            </Link>
            <Link
              href="/"
              className="brand-outline px-5 py-2.5 rounded-[10px] text-[14px]"
            >
              Back to Marketplace
            </Link>
          </div>
        </div>
      ) : (
        <>
          <ReconsentBanner compact />
          {/* Progress Bar */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-[13px]">
              <span className="font-semibold text-[#172522]">
                Step {step} of {STEPS.length}: {STEPS[step - 1]}
              </span>
              <span className="text-[#53615D] tabular-nums">{progressPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-[#E3E7DF] overflow-hidden">
              <div
                className="h-full bg-[#124B43] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
              {STEPS.map((label, idx) => {
                const n = idx + 1;
                const active = n === step;
                const done = n < step;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => handleJumpStep(n)}
                    className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition ${
                      active
                        ? "bg-[#124B43] text-white font-semibold"
                        : done
                          ? "bg-[#E9F1EE] text-[#124B43]"
                          : "bg-white border border-[#E3E7DF] text-[#53615D] hover:border-[#124B43]"
                    }`}
                  >
                    {n}. {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stage Card */}
          <div className="card-surface p-5 sm:p-7 space-y-5">
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-heading text-[20px] font-bold text-[#172522]">
                    1. Choose what you&apos;re listing
                  </h2>
                  <p className="text-[13px] text-[#53615D] mt-0.5">
                    Each vertical &amp; category uses its own transparent specification checklist.
                  </p>
                </div>

                {/* Vertical Switcher (only shown if >1 vertical visible) */}
                {multiVertical && (
                  <div className="space-y-2">
                    <span className="block text-[12px] font-semibold uppercase tracking-wide text-[#53615D]">
                      Marketplace Vertical
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {mktConfig.verticals.map((v) => {
                        const active = v.id === verticalId;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => handleVerticalChange(v.id)}
                            className={`p-3 rounded-[12px] border text-left transition flex flex-col gap-1 ${
                              active
                                ? "border-[#124B43] bg-[#124B43] text-white"
                                : "border-[#CFD6CC] bg-white text-[#172522] hover:border-[#124B43]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <IconByKey iconKey={v.iconKey} className="w-4 h-4 shrink-0" />
                              {v.rolloutStage === "admin_only" && (
                                <span
                                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                                    active
                                      ? "bg-[#B9EA66] text-[#172522]"
                                      : "bg-amber-100 text-amber-900"
                                  }`}
                                >
                                  Admin
                                </span>
                              )}
                              {v.rolloutStage === "beta" && (
                                <span
                                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                                    active
                                      ? "bg-[#B9EA66] text-[#172522]"
                                      : "bg-[#E9F1EE] text-[#124B43]"
                                  }`}
                                >
                                  Beta
                                </span>
                              )}
                            </div>
                            <span className="font-heading font-bold text-[13px] leading-tight">
                              {v.label}
                            </span>
                            <span
                              className={`text-[11px] ${
                                active ? "text-white/80" : "text-[#667570]"
                              }`}
                            >
                              Limit: {v.maxActiveListings} active
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {(verticalCategories.length > 0
                    ? verticalCategories
                    : CATEGORIES.map((c) => ({
                        id: c.id,
                        shortLabel: c.shortLabel,
                        description: c.label,
                        iconKey: "tag",
                      }))
                  ).map((c) => (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => handleCategoryChange(c.id)}
                      className={`p-4 rounded-[12px] border text-left transition flex items-start gap-3 ${
                        category === c.id
                          ? "border-[#124B43] bg-[#E9F1EE] text-[#124B43]"
                          : "border-[#E3E7DF] bg-white text-[#172522] hover:border-[#124B43]"
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          category === c.id ? "bg-[#124B43] text-white" : "bg-[#EFF2EB] text-[#124B43]"
                        }`}
                      >
                        <IconByKey iconKey={c.iconKey} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-heading font-bold text-[15px]">{c.shortLabel}</div>
                        <div className="text-[12px] text-[#53615D] mt-0.5 line-clamp-2">
                          {c.description}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Dynamic Searchable Sub-Type Dropdown (skipped for OLX-style Vehicles where Brand → Model comes first) */}
                {activeCategoryObj &&
                  activeCategoryObj.deviceTypes.length > 0 &&
                  !useCategoryFirstCatalog && (
                    <div className="pt-2 max-w-md space-y-1.5">
                      <SearchableSelect
                        label="What exactly are you selling?"
                        required
                        value={catalogDeviceTypeId || subType}
                        options={activeCategoryObj.deviceTypes.map((dt) => ({
                          value: dt.id,
                          label: dt.label,
                        }))}
                        placeholder="Select type..."
                        searchPlaceholder="Search types..."
                        onChange={handleSubTypeChange}
                      />
                      <span className="block text-[12px] text-[#53615D]">
                        Brands, models &amp; specs adapt automatically for{" "}
                        <strong className="text-[#124B43]">{subType}</strong>.
                      </span>
                    </div>
                  )}
                {useCategoryFirstCatalog && (
                  <div className="rounded-[10px] bg-[#E9F1EE]/70 border border-[#124B43]/15 px-3.5 py-2.5 text-[12px] text-[#124B43]">
                    Next, choose <strong>Brand → Model → Variant</strong> directly (just like OLX) — body type, fuel &amp; transmission auto-fill from your selection.
                  </div>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-heading text-[20px] font-bold text-[#172522]">
                    2. {isProperties ? "Property headline & basics" : isVehicles ? "Vehicle details" : "Product information"}
                  </h2>
                  <p className="text-[13px] text-[#53615D] mt-0.5">
                    {activeCategoryObj?.label} · Fields marked <span className="text-rose-600">*</span> are required.
                  </p>
                </div>

                {(isVehicles || isProperties) && (
                  <div className="p-3 rounded-[10px] bg-amber-50 border border-amber-200 text-[12px] text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      {isVehicles
                        ? "Privacy rule: Never enter full vehicle registration plates or 17-digit chassis/VIN numbers. Only the 2-letter RTO state code is collected in the next step."
                        : "Privacy rule: Never enter exact flat/house door numbers, Aadhaar, PAN, or ownership document images in public fields."}
                    </span>
                  </div>
                )}

                {isProperties ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
                    <label className="space-y-1.5 block sm:col-span-2">
                      <span className="font-semibold text-[#172522]">
                        {modelLabel} <span className="text-rose-600">*</span>
                      </span>
                      <input
                        value={model}
                        onChange={(e) => setModel(e.target.value)}
                        placeholder="e.g. Spacious 2 BHK with Balcony near Metro"
                        className="input-field"
                      />
                    </label>
                    <label className="space-y-1.5 block">
                      <span className="font-semibold text-[#172522]">{brandLabel}</span>
                      <input
                        value={brand}
                        onChange={(e) => setBrand(e.target.value)}
                        placeholder="e.g. DLF Phase 3 / Prestige Lakeside"
                        className="input-field"
                      />
                    </label>
                    <label className="space-y-1.5 block">
                      <span className="font-semibold text-[#172522]">{yearLabel}</span>
                      <select
                        value={purchaseYear}
                        onChange={(e) => setPurchaseYear(Number(e.target.value))}
                        className="input-field"
                      >
                        {yearOptions.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
                    {/* Brand */}
                    <div className="space-y-2">
                      {supportsCatalog && (useCategoryFirstCatalog || catalogDeviceTypeId) ? (
                        <SearchableSelect
                          label={brandLabel}
                          required={!isFurniture}
                          value={selectedBrandId}
                          loading={loadingBrands}
                          options={catalogBrands.map((b) => ({
                            value: b.id,
                            label: b.name,
                            badge: b.isRegional ? "India / Regional" : undefined,
                          }))}
                          placeholder={`Select ${brandLabel.toLowerCase()}...`}
                          searchPlaceholder="Search brands..."
                          emptyMessage="No matching brand in catalog"
                          otherOption={{
                            value: OTHER_BRAND,
                            label: "Other / Brand not listed",
                          }}
                          onChange={handleBrandSelect}
                        />
                      ) : (
                        <label className="space-y-1.5 block">
                          <span className="font-semibold text-[#172522]">
                            {brandLabel} {!isFurniture && <span className="text-rose-600">*</span>}
                          </span>
                          <input
                            value={brand}
                            onChange={(e) => setBrand(e.target.value)}
                            placeholder={isVehicles ? "e.g. Maruti Suzuki, Hyundai, Royal Enfield" : "e.g. Pepperfry, IKEA, Urban Ladder"}
                            className="input-field"
                          />
                        </label>
                      )}
                      {supportsCatalog && (useCategoryFirstCatalog || catalogDeviceTypeId) && isCustomBrand && (
                        <input
                          value={brand}
                          onChange={(e) => setBrand(e.target.value)}
                          placeholder={`Type ${brandLabel.toLowerCase()} manually`}
                          className="input-field"
                        />
                      )}
                    </div>

                    {/* Model */}
                    <div className="space-y-2">
                      {supportsCatalog && (useCategoryFirstCatalog || catalogDeviceTypeId) ? (
                        <SearchableSelect
                          label={modelLabel}
                          required
                          disabled={!selectedBrandId}
                          loading={loadingModels}
                          value={selectedModelId}
                          options={catalogModels.map((m) => ({
                            value: m.id,
                            label: m.name,
                            sublabel: [
                              useCategoryFirstCatalog ? m.deviceTypeLabel : "",
                              m.variantsCount > 0
                                ? `${m.variantsCount} variant${m.variantsCount === 1 ? "" : "s"}`
                                : "",
                            ]
                              .filter(Boolean)
                              .join(" · ") || undefined,
                          }))}
                          placeholder={
                            selectedBrandId ? `Select ${modelLabel.toLowerCase()}...` : "Choose a brand first"
                          }
                          searchPlaceholder="Search models..."
                          emptyMessage="No models listed for this brand yet"
                          otherOption={{
                            value: OTHER_MODEL,
                            label: "Other / Model not listed",
                          }}
                          onChange={handleModelSelect}
                        />
                      ) : (
                        <label className="space-y-1.5 block">
                          <span className="font-semibold text-[#172522]">
                            {modelLabel} <span className="text-rose-600">*</span>
                          </span>
                          <input
                            value={model}
                            onChange={(e) => setModel(e.target.value)}
                            placeholder={isVehicles ? "e.g. Swift, Activa 6G, Classic 350" : "e.g. Solid Sheesham 3-Seater Sofa"}
                            className="input-field"
                          />
                        </label>
                      )}
                      {supportsCatalog && (useCategoryFirstCatalog || catalogDeviceTypeId) && isCustomModel && selectedBrandId && (
                        <input
                          value={model}
                          onChange={(e) => setModel(e.target.value)}
                          placeholder={`Type exact ${modelLabel.toLowerCase()} manually`}
                          className="input-field"
                        />
                      )}
                    </div>

                    {/* Optional body type picker for unlisted Vehicles brand/model */}
                    {useCategoryFirstCatalog &&
                      (isCustomBrand || isCustomModel) &&
                      activeCategoryObj &&
                      activeCategoryObj.deviceTypes.length > 0 && (
                        <label className="space-y-1.5 block sm:col-span-2">
                          <span className="font-semibold text-[#172522]">
                            Body / Vehicle Type
                          </span>
                          <select
                            value={catalogDeviceTypeId}
                            onChange={(e) => {
                              const dt = activeCategoryObj.deviceTypes.find(
                                (d) => d.id === e.target.value
                              );
                              setCatalogDeviceTypeId(e.target.value);
                              if (dt) setSubType(dt.label);
                            }}
                            className="input-field"
                          >
                            {activeCategoryObj.deviceTypes.map((dt) => (
                              <option key={dt.id} value={dt.id}>
                                {dt.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}

                    {/* Variant (only for catalog models with variants) */}
                    {supportsCatalog && !isCustomModel && selectedModelId && catalogVariants.length > 0 && (
                      <div className="sm:col-span-2 space-y-1.5">
                        <SearchableSelect
                          label="Variant"
                          required={isElectronics}
                          loading={loadingVariants}
                          value={selectedVariantId}
                          options={catalogVariants.map((v) => ({
                            value: v.id,
                            label: v.label,
                            sublabel:
                              v.colors.length > 0
                                ? `Colors: ${v.colors.slice(0, 4).join(", ")}${v.colors.length > 4 ? "…" : ""}`
                                : undefined,
                          }))}
                          placeholder="Select exact variant..."
                          searchPlaceholder="Search variant..."
                          otherOption={{
                            value: OTHER_VARIANT,
                            label: "Other / Variant not listed",
                          }}
                          onChange={handleVariantSelect}
                        />
                      </div>
                    )}

                    {/* Storage / Variant / Size (hide duplicate locked box when motorized vehicle already has Variant selected) */}
                    {!(isMotorizedVehicle && activeVariant?.storage) && (
                      <label className="space-y-1.5 block">
                        <span className="font-semibold text-[#172522]">
                          {primaryLabel} {isElectronics && <span className="text-rose-600">*</span>}
                        </span>
                        <input
                          value={storage}
                          onChange={(e) => setStorage(e.target.value)}
                          readOnly={Boolean(activeVariant?.storage)}
                          placeholder={primaryPlaceholder}
                          className={`input-field ${
                            activeVariant?.storage ? "bg-[#F2F5F2] text-[#124B43] font-medium" : ""
                          }`}
                        />
                      </label>
                    )}

                    {/* Free-text Engine CC / Capacity for motorized vehicles */}
                    {isMotorizedVehicle && (
                      <label className="space-y-1.5 block">
                        <span className="font-semibold text-[#172522]">
                          Engine CC / Capacity{" "}
                          <span className="text-[12px] font-normal text-[#667570]">
                            (optional)
                          </span>
                        </span>
                        <input
                          value={categorySpecs.engineCc || ""}
                          onChange={(e) =>
                            setCategorySpecs((prev) => ({
                              ...prev,
                              engineCc: e.target.value,
                            }))
                          }
                          placeholder={engineCcPlaceholder}
                          maxLength={40}
                          className="input-field"
                        />
                      </label>
                    )}

                    {/* RAM (Electronics only!) */}
                    {isElectronics && (
                      <label className="space-y-1.5 block">
                        <span className="font-semibold text-[#172522]">RAM</span>
                        <input
                          value={ram}
                          onChange={(e) => setRam(e.target.value)}
                          readOnly={Boolean(activeVariant?.ram)}
                          placeholder="e.g. 8GB RAM, 16GB RAM (if applicable)"
                          className={`input-field ${
                            activeVariant?.ram ? "bg-[#F2F5F2] text-[#124B43] font-medium" : ""
                          }`}
                        />
                      </label>
                    )}

                    {/* Color / Finish */}
                    <div className="space-y-1.5">
                      {activeVariant && activeVariant.colors.length > 0 && !customColorMode ? (
                        <SearchableSelect
                          label="Color / Finish"
                          value={color}
                          options={activeVariant.colors.map((c) => ({ value: c, label: c }))}
                          placeholder="Select color..."
                          searchPlaceholder="Search colors..."
                          otherOption={{ value: OTHER_COLOR, label: "Other color" }}
                          onChange={(val) => {
                            if (val === OTHER_COLOR) {
                              setCustomColorMode(true);
                              setColor("");
                            } else {
                              setColor(val);
                            }
                          }}
                        />
                      ) : (
                        <label className="space-y-1.5 block">
                          <span className="font-semibold text-[#172522]">Color / Finish</span>
                          <input
                            value={color}
                            onChange={(e) => setColor(e.target.value)}
                            placeholder="e.g. Natural Walnut, White, Pearl Black"
                            className="input-field"
                          />
                        </label>
                      )}
                    </div>

                    <label className="space-y-1.5 block">
                      <span className="font-semibold text-[#172522]">
                        {yearLabel} <span className="text-rose-600">*</span>
                      </span>
                      <select
                        value={purchaseYear}
                        onChange={(e) => setPurchaseYear(Number(e.target.value))}
                        className="input-field"
                      >
                        {yearOptions.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </label>

                    {isElectronics && (
                      <label className="space-y-1.5 block sm:col-span-2">
                        <span className="font-semibold text-[#172522]">{meta.serialLabel}</span>
                        <input
                          value={imeiMasked}
                          onChange={(e) => setImeiMasked(e.target.value)}
                          placeholder="e.g. 4921 (always masked publicly)"
                          className="input-field font-mono"
                        />
                      </label>
                    )}
                  </div>
                )}

                {computedTitle && (
                  <div className="rounded-[10px] bg-[#E9F1EE] border border-[#124B43]/20 px-3.5 py-2.5 text-[13px]">
                    <span className="text-[#4B5C57]">Listing title preview: </span>
                    <strong className="text-[#124B43] font-heading">{computedTitle}</strong>
                  </div>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-heading text-[20px] font-bold text-[#172522]">
                      3. Specifications
                    </h2>
                    <p className="text-[13px] text-[#53615D] mt-0.5">
                      Tailored for {activeCategoryObj?.label} (shown as seller-provided).
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                      missingSpecs.length === 0
                        ? "brand-pill"
                        : "bg-amber-50 text-amber-900 border border-amber-200"
                    }`}
                  >
                    {completedRequiredCount}/{requiredSpecs.length} required complete
                  </span>
                </div>

                {specDefs.length === 0 ? (
                  <div className="p-4 rounded-[10px] bg-[#F7F8F4] text-[13px] text-[#53615D]">
                    No additional category specifications required. Click Continue to proceed.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
                    {specDefs
                      .filter((field) => !(isMotorizedVehicle && field.fieldKey === "engineCc"))
                      .map((field) => {
                      const val = categorySpecs[field.fieldKey] || "";
                      const isOtherCustom = Boolean(customSpecKeys[field.fieldKey]);
                      const isRera = field.fieldKey === "reraId";

                      return (
                        <div key={field.fieldKey} className="space-y-1.5">
                          {field.fieldType === "select" && !isOtherCustom ? (
                            <SearchableSelect
                              label={field.label}
                              required={field.required}
                              value={val}
                              options={field.options.map((opt) => ({
                                value: opt,
                                label: opt,
                              }))}
                              placeholder={field.placeholder || `Select ${field.label.toLowerCase()}...`}
                              searchPlaceholder={`Search ${field.label.toLowerCase()}...`}
                              otherOption={
                                field.allowOther
                                  ? { value: OTHER_SPEC, label: "Other (type manually)" }
                                  : undefined
                              }
                              onChange={(next) => {
                                if (next === OTHER_SPEC) {
                                  setCustomSpecKeys((prev) => ({
                                    ...prev,
                                    [field.fieldKey]: true,
                                  }));
                                  setCategorySpecs((prev) => ({
                                    ...prev,
                                    [field.fieldKey]: "",
                                  }));
                                } else if (isElectronics && field.fieldKey === meta.subTypeSpecKey && next) {
                                  handleSubTypeChange(next);
                                } else {
                                  setCategorySpecs((prev) => ({
                                    ...prev,
                                    [field.fieldKey]: next,
                                  }));
                                }
                              }}
                            />
                          ) : (
                            <label className="space-y-1.5 block">
                              <span className="font-semibold text-[#172522] flex items-center justify-between gap-2">
                                <span>
                                  {field.label}{" "}
                                  {field.unit ? (
                                    <span className="text-[#667570] font-normal">({field.unit})</span>
                                  ) : null}{" "}
                                  {field.required && <span className="text-rose-600">*</span>}
                                </span>
                                {isOtherCustom && field.fieldType === "select" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCustomSpecKeys((prev) => ({
                                        ...prev,
                                        [field.fieldKey]: false,
                                      }))
                                    }
                                    className="text-[11px] font-medium text-[#124B43] hover:underline"
                                  >
                                    Back to list
                                  </button>
                                )}
                              </span>
                              <input
                                type={
                                  field.fieldType === "number" || field.fieldType === "year"
                                    ? "number"
                                    : "text"
                                }
                                value={val}
                                onChange={(e) =>
                                  setCategorySpecs((prev) => ({
                                    ...prev,
                                    [field.fieldKey]: e.target.value,
                                  }))
                                }
                                placeholder={field.placeholder || ""}
                                className="input-field"
                              />
                            </label>
                          )}
                          {isRera && (
                            <span className="block text-[11px] text-amber-800">
                              Optional — shown publicly as &ldquo;Seller-declared — not independently verified&rdquo;.
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4 text-[13px]">
                <div>
                  <h2 className="font-heading text-[20px] font-bold text-[#172522]">
                    4. {isProperties ? "Additional property notes" : "Condition & disclosure"}
                  </h2>
                  <p className="text-[13px] text-[#53615D] mt-0.5">
                    {isProperties
                      ? "Property age, furnishing, and possession status were captured in Specs."
                      : "Be honest — accurate disclosures prevent wasted meetups."}
                  </p>
                </div>

                {!supportsCondition ? (
                  <div className="space-y-3">
                    <div className="p-4 rounded-[12px] bg-[#E9F1EE]/60 border border-[#124B43]/15 text-[#124B43]">
                      Condition grading is not used for Properties. Buyers will review your area, BHK/sharing, furnishing, possession status &amp; photos.
                    </div>
                    <label className="space-y-1.5 block">
                      <span className="font-semibold text-[#172522]">
                        Society amenities / restrictions / renovation notes (optional)
                      </span>
                      <textarea
                        rows={2}
                        value={defectsNote}
                        onChange={(e) => setDefectsNote(e.target.value)}
                        placeholder="e.g. Lift, 24x7 water, gated security, recently painted..."
                        className="input-field"
                      />
                    </label>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-3 gap-2.5">
                      {CONDITION_GRADES.map((g) => (
                        <button
                          type="button"
                          key={g}
                          onClick={() => setConditionGrade(g)}
                          className={`py-2.5 rounded-[10px] border font-semibold transition ${
                            conditionGrade === g
                              ? "border-[#124B43] bg-[#E9F1EE] text-[#124B43]"
                              : "border-[#CFD6CC] text-[#4B5C57] hover:border-[#124B43]"
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>

                    <div className={`grid grid-cols-1 ${hasScreenField ? "sm:grid-cols-2" : ""} gap-4`}>
                      {hasScreenField && (
                        <label className="space-y-1.5 block">
                          <span className="font-semibold text-[#172522]">Screen Condition</span>
                          <select
                            value={screenCondition}
                            onChange={(e) => setScreenCondition(e.target.value)}
                            className="input-field"
                          >
                            <option value="">Select screen condition</option>
                            <option>Flawless</option>
                            <option>Minor micro-scratches</option>
                            <option>Visible scratch</option>
                            <option>Replaced / hairline crack</option>
                            <option>N/A (No screen)</option>
                          </select>
                        </label>
                      )}
                      <label className="space-y-1.5 block">
                        <span className="font-semibold text-[#172522]">
                          {isVehicles ? "Body & Paint Condition" : "Body / Exterior Condition"}
                        </span>
                        <select
                          value={bodyCondition}
                          onChange={(e) => setBodyCondition(e.target.value)}
                          className="input-field"
                        >
                          <option value="">Select exterior condition</option>
                          <option>Zero dents or scratches</option>
                          <option>Light signs of use</option>
                          <option>Visible scuff / minor marks</option>
                          <option>Minor dent / repair disclosed</option>
                        </select>
                      </label>
                    </div>

                    {hasBatteryField && (
                      <label className="block p-4 rounded-[12px] bg-[#F7F8F4] border border-[#E3E7DF] space-y-1.5">
                        <div className="flex justify-between font-semibold text-[#172522]">
                          <span>Battery Health % (optional, seller-reported)</span>
                          <span className="text-[#124B43] tabular-nums">
                            {batteryHealth.trim() ? `${batteryHealth}%` : "Not specified"}
                          </span>
                        </div>
                        <input
                          type="number"
                          min={50}
                          max={100}
                          value={batteryHealth}
                          onChange={(e) => setBatteryHealth(e.target.value)}
                          placeholder="Enter 50–100 if known (leave blank if N/A)"
                          className="input-field tabular-nums"
                        />
                      </label>
                    )}

                    {isElectronics && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <label className="flex items-center gap-2.5 p-3 rounded-[10px] border border-[#E3E7DF] cursor-pointer font-medium">
                          <input
                            type="checkbox"
                            checked={boxAvailable}
                            onChange={(e) => setBoxAvailable(e.target.checked)}
                          />
                          Original box included
                        </label>
                        <label className="flex items-center gap-2.5 p-3 rounded-[10px] border border-[#E3E7DF] cursor-pointer font-medium">
                          <input
                            type="checkbox"
                            checked={warrantyActive}
                            onChange={(e) => setWarrantyActive(e.target.checked)}
                          />
                          Under brand warranty
                        </label>
                      </div>
                    )}

                    {isElectronics && warrantyActive && (
                      <input
                        value={warrantyNote}
                        onChange={(e) => setWarrantyNote(e.target.value)}
                        placeholder="e.g. Under Warranty (6 mo left)"
                        className="input-field"
                      />
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <label className="flex items-center gap-2.5 p-3 rounded-[10px] border border-[#E3E7DF] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={portsOk}
                          onChange={(e) => setPortsOk(e.target.checked)}
                        />
                        <span>{functionalCheckLabel}</span>
                      </label>
                      <label className="flex items-center gap-2.5 p-3 rounded-[10px] border border-amber-300 bg-amber-50 text-amber-900 cursor-pointer font-medium">
                        <input
                          type="checkbox"
                          checked={previousRepairs}
                          onChange={(e) => setPreviousRepairs(e.target.checked)}
                        />
                        <span>
                          {isVehicles
                            ? "Disclose accident / major repair"
                            : "Disclose previous repair / wear"}
                        </span>
                      </label>
                    </div>

                    {previousRepairs && (
                      <input
                        value={defectsNote}
                        onChange={(e) => setDefectsNote(e.target.value)}
                        placeholder={
                          isVehicles
                            ? "e.g. bumper repainted in 2024, clutch plate replaced..."
                            : "e.g. leg tightened, small fabric mark, authorized repair..."
                        }
                        className="input-field border-amber-300 bg-amber-50/40"
                      />
                    )}
                  </>
                )}
              </div>
            )}

            {step === 5 && (
              <div className="space-y-5 text-[13px]">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-heading text-[20px] font-bold text-[#172522]">
                      5. Photos {isElectronics || isFurniture ? "& supporting documents" : ""}
                    </h2>
                    <p className="text-[13px] text-[#53615D] mt-0.5">
                      Upload at least <strong>{minPhotos} clear photos</strong> (max {maxPhotos}) so buyers can inspect before meeting.
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums ${
                      photos.length >= minPhotos
                        ? "bg-[#E9F1EE] text-[#124B43]"
                        : "bg-amber-50 text-amber-800 border border-amber-200"
                    }`}
                  >
                    {photos.length >= minPhotos ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {photos.length}/{maxPhotos} photos
                      </>
                    ) : (
                      <>Required: {photos.length}/{minPhotos} min</>
                    )}
                  </span>
                </div>

                {(isVehicles || isProperties) && (
                  <div className="p-3 rounded-[10px] bg-amber-50 border border-amber-200 text-[12px] text-amber-900">
                    {isVehicles
                      ? "Safety tip: Blur or cover your license plate before uploading. Do not upload photos of your RC, Aadhaar, or insurance papers."
                      : "Safety tip: Avoid uploading photos showing flat/house door numbers, electricity bills, or identity/title deeds."}
                  </div>
                )}

                <label
                  className={`w-full h-36 rounded-[12px] border-2 border-dashed flex flex-col items-center justify-center gap-1.5 cursor-pointer transition text-center px-4 ${
                    photos.length >= maxPhotos
                      ? "border-[#E3E7DF] bg-[#F7F8F4]/60 opacity-60 cursor-not-allowed"
                      : "border-[#CFD6CC] hover:border-[#124B43] bg-[#F7F8F4]"
                  }`}
                >
                  <Upload className="w-6 h-6 text-[#124B43]" />
                  <div className="font-semibold text-[#172522]">
                    {uploading === "photo"
                      ? "Uploading photo..."
                      : photos.length >= maxPhotos
                        ? `Maximum ${maxPhotos} photos uploaded`
                        : "Upload photos (JPG / PNG / WebP) *"}
                  </div>
                  <div className="text-[#53615D] text-xs">
                    {photoHint} · Min {minPhotos} required ({photos.length}/{maxPhotos}, max 5 MB each)
                  </div>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={photos.length >= maxPhotos || uploading !== null}
                    className="hidden"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      e.target.value = "";
                      if (files.length > 0) uploadFiles(files, "photo");
                    }}
                  />
                </label>

                {photos.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                    {photos.map((url, idx) => (
                      <div
                        key={url + idx}
                        className="relative aspect-square rounded-[10px] overflow-hidden border border-[#E3E7DF]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`Uploaded photo ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          aria-label={`Remove photo ${idx + 1}`}
                          onClick={() =>
                            setPhotos((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="absolute top-1 right-1 p-1 rounded-full bg-[#172522]/80 text-white hover:bg-rose-600"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {(isElectronics || isFurniture) && (
                  <>
                    <label className="flex items-center gap-2.5 p-3 rounded-[10px] border border-[#E3E7DF] cursor-pointer font-medium">
                      <input
                        type="checkbox"
                        checked={billAvailable}
                        onChange={(e) => setBillAvailable(e.target.checked)}
                      />
                      Original purchase invoice available to show at meetup
                    </label>

                    <label className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-[12px] border border-dashed border-[#124B43]/40 bg-[#E9F1EE]/60 cursor-pointer hover:bg-[#E9F1EE] transition">
                      <div className="flex items-start gap-2.5">
                        <FileText className="w-5 h-5 text-[#124B43] shrink-0 mt-0.5" />
                        <div>
                          <div className="font-semibold text-[#124B43]">
                            {billUrl
                              ? "✓ Redacted invoice stored privately"
                              : "Upload Redacted Invoice (Optional)"}
                          </div>
                          <div className="text-[12px] text-[#4B5C57]">
                            Blur your address, phone &amp; payment details first. Stored privately — never shown publicly.
                          </div>
                        </div>
                      </div>
                      <span className="brand-btn px-3.5 py-2 rounded-[8px] text-xs shrink-0 text-center">
                        {uploading === "bill" ? "Uploading..." : "Attach Bill"}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = "";
                          if (f) uploadFiles([f], "bill");
                        }}
                      />
                    </label>
                  </>
                )}
              </div>
            )}

            {step === 6 && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-heading text-[20px] font-bold text-[#172522]">
                    6. {allowedTx.length > 1 ? "Listing type & price" : "Set your asking price"}
                  </h2>
                  <p className="text-[13px] text-[#53615D] mt-0.5">
                    Max {formatINRCompact(maxPriceInr)} for {activeVertical?.label || "this category"}.
                  </p>
                </div>

                {allowedTx.length > 1 && (
                  <div className="space-y-1.5">
                    <span className="block text-[13px] font-semibold text-[#172522]">
                      Transaction Type <span className="text-rose-600">*</span>
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {allowedTx.map((tx) => (
                        <button
                          key={tx}
                          type="button"
                          onClick={() => setTransactionType(tx)}
                          className={`px-4 py-2 rounded-[10px] border text-[13px] font-semibold transition ${
                            transactionType === tx
                              ? "bg-[#124B43] text-white border-[#124B43]"
                              : "bg-white text-[#172522] border-[#CFD6CC] hover:border-[#124B43]"
                          }`}
                        >
                          {TX_LABELS[tx] || tx}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {supportsPriceEstimate && priceHint && (
                  <div className="rounded-[12px] bg-[#E9F1EE] border border-[#124B43]/15 p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="text-[13px] font-semibold text-[#124B43] flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4" />
                          Estimated Price Range (Guide Only)
                        </div>
                        <div className="text-[12px] text-[#4B5C57] mt-0.5">
                          {priceHint.matchedModel
                            ? `Based on curated benchmark: ${priceHint.matchedModel}`
                            : "Based on category depreciation estimate"}
                        </div>
                      </div>
                      <div className="price-text text-xl font-extrabold text-[#124B43] tabular-nums">
                        {formatINR(priceHint.low)} – {formatINR(priceHint.high)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPriceInr(String(priceHint.mid))}
                      className="brand-btn px-3.5 py-1.5 rounded-[8px] text-[12px]"
                    >
                      Use midpoint ({formatINR(priceHint.mid)})
                    </button>
                  </div>
                )}

                <label className="space-y-1.5 block text-[13px]">
                  <span className="font-semibold text-[#172522]">
                    {isRentalTx ? "Monthly Rent / Charge (₹/mo)" : "Your Asking Price (₹)"}{" "}
                    <span className="text-rose-600">*</span>
                  </span>
                  <input
                    type="number"
                    min={500}
                    max={maxPriceInr}
                    value={priceInr}
                    onChange={(e) => setPriceInr(e.target.value)}
                    placeholder={isRentalTx ? "e.g. 22000" : "Enter asking price in ₹ (min 500)"}
                    className="input-field price-text text-2xl font-extrabold tabular-nums py-3"
                  />
                  {Number(priceInr) >= 100000 && (
                    <span className="text-[12px] font-medium text-[#124B43]">
                      Displays as: {formatPriceWithTransaction(Number(priceInr), transactionType)}
                    </span>
                  )}
                </label>

                {supportsPriceEstimate && priceHint?.verdict && priceHint.verdictMessage && (
                  <div
                    className={`p-3 rounded-[10px] border text-[13px] flex items-start gap-2 ${
                      priceHint.verdict === "FAIR"
                        ? "bg-[#E9F1EE] border-[#124B43]/20 text-[#124B43]"
                        : priceHint.verdict === "SUSPICIOUSLY_LOW"
                          ? "bg-rose-50 border-rose-200 text-rose-800"
                          : "bg-amber-50 border-amber-200 text-amber-900"
                    }`}
                  >
                    {priceHint.verdict === "FAIR" ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span>{priceHint.verdictMessage}</span>
                  </div>
                )}

                <label className="flex items-center gap-2.5 p-3 rounded-[10px] border border-[#E3E7DF] text-[13px] cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={negotiable}
                    onChange={(e) => setNegotiable(e.target.checked)}
                  />
                  Open to structured offers from verified buyers
                </label>
              </div>
            )}

            {step === 7 && (
              <div className="space-y-5 text-[13px]">
                <div>
                  <h2 className="font-heading text-[20px] font-bold text-[#172522]">
                    7. Preview &amp; submission
                  </h2>
                  <p className="text-[13px] text-[#53615D] mt-0.5">
                    Confirm your city, approximate area, description, and owner declaration.
                  </p>
                </div>

                {/* Summary Preview Card */}
                <div className="rounded-[12px] bg-[#F7F8F4] border border-[#E3E7DF] p-4 flex flex-col sm:flex-row gap-4">
                  <div className="w-full sm:w-28 h-28 rounded-[10px] bg-[#EFF2EB] overflow-hidden shrink-0 flex items-center justify-center">
                    {photos[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={photos[0]}
                        alt="Listing preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Camera className="w-6 h-6 text-[#667570]" />
                    )}
                  </div>
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="font-heading text-[17px] font-bold text-[#172522] truncate">
                        {computedTitle || "Your Listing Title"}
                      </div>
                      {(isProperties || transactionType !== "SALE") && (
                        <span className="px-2 py-0.5 rounded bg-[#124B43] text-white text-[10px] font-bold uppercase">
                          {TX_LABELS[transactionType] || transactionType}
                        </span>
                      )}
                    </div>
                    <div className="price-text text-[20px] font-extrabold text-[#124B43] tabular-nums">
                      {formatPriceWithTransaction(Number(priceInr) || 0, transactionType)}
                    </div>
                    <div className="text-[#4B5C57]">
                      {supportsCondition && conditionGrade ? `${conditionGrade} · ` : ""}
                      {purchaseYear}
                      {(isElectronics || isFurniture) &&
                        ` · ${billAvailable ? "Invoice declared" : "No bill"}`}
                    </div>
                    <div className="text-[12px] text-[#53615D] flex flex-wrap gap-x-3 gap-y-0.5 pt-1">
                      {Object.entries(categorySpecs)
                        .filter(([, v]) => v)
                        .slice(0, 6)
                        .map(([k, v]) => (
                          <span key={k}>
                            <strong>{specLabelMap.get(k) || k}:</strong> {v}
                          </span>
                        ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5 block">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#172522]">
                        City <span className="text-rose-600">*</span>
                      </span>
                      <button
                        type="button"
                        disabled={detectingLoc}
                        onClick={async () => {
                          setDetectingLoc(true);
                          try {
                            let resolvedCity = "";
                            let resolvedLocality = "";
                            const r = await fetch("/api/location/detect", { cache: "no-store" });
                            if (r.ok) {
                              const d = await r.json();
                              resolvedCity = d.city || "";
                            }
                            if (!resolvedCity && typeof navigator !== "undefined" && navigator.geolocation) {
                              const coords = await new Promise<GeolocationCoordinates | null>((resolve) => {
                                navigator.geolocation.getCurrentPosition(
                                  (pos) => resolve(pos.coords),
                                  () => resolve(null),
                                  { enableHighAccuracy: false, timeout: 3500, maximumAge: 300000 }
                                );
                              });
                              if (coords) {
                                const gr = await fetch(
                                  `/api/location/detect?lat=${coords.latitude}&lon=${coords.longitude}`,
                                  { cache: "no-store" }
                                );
                                if (gr.ok) {
                                  const gd = await gr.json();
                                  resolvedCity = gd.city || "";
                                  resolvedLocality = gd.locality || "";
                                }
                              }
                            }
                            if (resolvedCity) {
                              const norm = normalizeDetectedCity(resolvedCity);
                              const isListed = INDIA_CITIES.some((c) => c === norm);
                              setCustomCityMode(!isListed);
                              setCity(norm);
                              setMeetupZone("");
                              if (resolvedLocality) setLocality(resolvedLocality);
                              showToast(`Detected city: ${norm}`);
                            } else {
                              showToast("Couldn't detect city — select or type it below.");
                            }
                          } catch {
                            showToast("Location check failed — enter city manually.");
                          } finally {
                            setDetectingLoc(false);
                          }
                        }}
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#124B43] hover:underline"
                      >
                        <LocateFixed className="w-3.5 h-3.5" />
                        {detectingLoc ? "Detecting..." : "Use my location"}
                      </button>
                    </div>
                    {customCityMode ? (
                      <div className="flex gap-1.5">
                        <input
                          value={city}
                          onChange={(e) => {
                            setCity(e.target.value);
                            setMeetupZone("");
                          }}
                          placeholder="Enter your city"
                          className="input-field"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setCustomCityMode(false);
                            setCity("Delhi");
                            setMeetupZone("");
                          }}
                          className="px-2.5 rounded-[10px] border border-[#CFD6CC] text-[12px] text-[#53615D] shrink-0"
                        >
                          List
                        </button>
                      </div>
                    ) : (
                      <CitySelect
                        value={city}
                        showDetectButton={false}
                        onChange={(nextCity) => {
                          setCity(nextCity);
                          setMeetupZone("");
                        }}
                        onSelectOther={() => {
                          setCustomCityMode(true);
                          setCity("");
                          setMeetupZone("");
                        }}
                        otherLabel="Other Indian city not listed"
                        ariaLabel="Select city in India"
                      />
                    )}
                  </div>
                  <label className="space-y-1.5 block">
                    <span className="font-semibold text-[#172522]">
                      Approximate Area / Sector / Locality <span className="text-rose-600">*</span>
                    </span>
                    <input
                      value={locality}
                      onChange={(e) => setLocality(e.target.value)}
                      placeholder="e.g. Dwarka Sector 18, Indiranagar, Bandra West..."
                      className="input-field"
                    />
                  </label>
                  <label className="space-y-1.5 block sm:col-span-2">
                    <span className="font-semibold text-[#172522] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#124B43]" />
                      Preferred Meetup Zone{" "}
                      <span className="text-[12px] font-normal text-[#667570]">
                        (Optional)
                      </span>
                    </span>
                    <select
                      value={meetupZone}
                      onChange={(e) => setMeetupZone(e.target.value)}
                      className="input-field"
                    >
                      <option value="">Skip — decide meetup spot in chat</option>
                      {getMeetupZonesForCity(city).map((z) => (
                        <option key={z} value={z}>
                          {z}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1.5 block sm:col-span-2">
                    <span className="font-semibold text-[#172522]">
                      Description (no phone numbers, links, or broker terms){" "}
                      <span className="text-rose-600">*</span>
                    </span>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Share honest usage history, details & reason for listing..."
                      className="input-field"
                    />
                    <span className="text-[12px] text-[#667570]">
                      {description.trim().length}/15 minimum characters
                    </span>
                  </label>
                </div>

                {activeVertical?.safetyNotice && (
                  <div className="p-3.5 rounded-[12px] bg-[#F7F8F4] border border-[#E3E7DF] text-[12px] text-[#4B5C57] flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#124B43] shrink-0 mt-0.5" />
                    <span>{activeVertical.safetyNotice}</span>
                  </div>
                )}

                <label className="flex items-start gap-2.5 p-4 rounded-[12px] border border-[#124B43]/30 bg-[#E9F1EE]/70 cursor-pointer text-[#172522]">
                  <input
                    type="checkbox"
                    checked={endUserDeclared}
                    onChange={(e) => setEndUserDeclared(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    <strong>Owner Declaration:</strong> {ownerDeclarationLabel}
                  </span>
                </label>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-[10px] bg-rose-50 border border-rose-200 text-[13px] font-medium text-rose-800">
                {error}
              </div>
            )}

            {/* Navigation Footer */}
            <div className="pt-4 border-t border-[#EFF2EB] flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={step === 1}
                onClick={() => {
                  setError("");
                  setStep((s) => Math.max(1, s - 1));
                }}
                className="px-4 py-2.5 rounded-[10px] border border-[#CFD6CC] text-[13px] font-semibold text-[#4B5C57] hover:bg-[#F7F8F4] disabled:opacity-40"
              >
                ← Back
              </button>

              {step < STEPS.length ? (
                <button
                  type="button"
                  onClick={goNext}
                  className="brand-btn px-6 py-2.5 rounded-[10px] text-[14px]"
                >
                  Continue to {STEPS[step]} →
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting || uploading !== null}
                  onClick={handlePublish}
                  className="brand-btn px-6 py-2.5 rounded-[10px] text-[14px] flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {submitting ? "Submitting..." : "Publish Listing"}
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
