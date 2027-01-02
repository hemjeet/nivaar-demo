"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  LayoutGrid,
  LocateFixed,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
  Zap,
} from "lucide-react";
import { normalizeDetectedCity } from "@/lib/constants";
import type { ListingDTO, MarketplaceConfigDTO } from "@/lib/types";
import { ListingCard } from "./ListingCard";
import { CitySelect } from "./CitySelect";
import { IconByKey } from "./IconByKey";
import { useApp } from "./AppProvider";

const TX_LABELS: Record<string, string> = {
  SALE: "Buy / Sale",
  RENT: "Rent",
  LEASE: "Lease",
  PG: "PG / Shared",
};

const QUICK_SUBCATEGORIES: Array<{
  label: string;
  category: string;
  specKey: string;
  specVal: string;
}> = [
  { label: "Keyboard & Mouse", category: "desktops", specKey: "setupType", specVal: "Keyboard / Mouse" },
  { label: "Headphones", category: "audio", specKey: "deviceType", specVal: "Over-Ear Headphones" },
  { label: "Earbuds", category: "audio", specKey: "deviceType", specVal: "Wireless Earbuds" },
  { label: "Smartwatch", category: "audio", specKey: "deviceType", specVal: "Smartwatch" },
  { label: "Monitor", category: "pc", specKey: "componentType", specVal: "Monitor" },
  { label: "GPU", category: "pc", specKey: "componentType", specVal: "Graphics Card (GPU)" },
  { label: "Router", category: "desktops", specKey: "setupType", specVal: "Router / Networking" },
  { label: "Printer", category: "desktops", specKey: "setupType", specVal: "Printer / Scanner" },
  { label: "Smart TV", category: "appliances", specKey: "applianceType", specVal: "Smart TV / LED TV" },
  { label: "Fridge", category: "appliances", specKey: "applianceType", specVal: "Refrigerator / Fridge" },
  { label: "Washing Machine", category: "appliances", specKey: "applianceType", specVal: "Washing Machine" },
  { label: "AC", category: "appliances", specKey: "applianceType", specVal: "Air Conditioner (AC)" },
];

function ListingSkeleton() {
  return (
    <div className="card-surface overflow-hidden flex flex-col p-2 space-y-2.5">
      <div className="aspect-square rounded-[12px] skeleton" />
      <div className="px-1 space-y-2 pb-1">
        <div className="h-4 w-4/5 rounded skeleton" />
        <div className="h-5 w-2/5 rounded skeleton" />
        <div className="h-3.5 w-3/5 rounded skeleton" />
        <div className="h-3 w-1/2 rounded skeleton" />
      </div>
    </div>
  );
}

export function MarketplaceFeed({
  initialListings,
  initialConfig,
}: {
  initialListings: ListingDTO[];
  initialConfig: MarketplaceConfigDTO;
}) {
  const searchParams = useSearchParams();
  const { user, openAuthModal, showToast } = useApp();
  const feedRef = useRef<HTMLElement>(null);
  const firstMountRef = useRef(true);
  const fetchSeqRef = useRef(0);

  const [config, setConfig] = useState<MarketplaceConfigDTO>(initialConfig);
  const [listings, setListings] = useState<ListingDTO[]>(initialListings);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Restore active filters cleanly from URL search params
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [city, setCity] = useState(() => {
    const paramCity = searchParams.get("city");
    if (paramCity) return normalizeDetectedCity(paramCity);
    return "All India";
  });
  const cityRef = useRef(city);
  useEffect(() => {
    cityRef.current = city;
  }, [city]);
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [vertical, setVertical] = useState(searchParams.get("vertical") || "all");
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const [transactionType, setTransactionType] = useState(
    (searchParams.get("transactionType") || "").toUpperCase()
  );
  const [billOnly, setBillOnly] = useState(searchParams.get("bill") === "true");
  const [warrantyOnly, setWarrantyOnly] = useState(
    searchParams.get("warranty") === "true"
  );
  const [emailVerifiedOnly, setEmailVerifiedOnly] = useState(
    searchParams.get("emailVerified") === "true" ||
      searchParams.get("aadhaar") === "true"
  );
  const [freshOnly, setFreshOnly] = useState(searchParams.get("fresh") === "true");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
  const [storageFilter, setStorageFilter] = useState(searchParams.get("storage") || "");
  const [ramFilter, setRamFilter] = useState(searchParams.get("ram") || "");
  const [minBattery, setMinBattery] = useState(searchParams.get("minBattery") || "");
  const [specKey, setSpecKey] = useState(searchParams.get("specKey") || "");
  const [specVal, setSpecVal] = useState(searchParams.get("specVal") || "");
  const [specKey2, setSpecKey2] = useState(searchParams.get("specKey2") || "");
  const [specVal2, setSpecVal2] = useState(searchParams.get("specVal2") || "");
  const [specMaxKey, setSpecMaxKey] = useState(searchParams.get("specMaxKey") || "");
  const [specMaxVal, setSpecMaxVal] = useState(searchParams.get("specMaxVal") || "");
  const [specMinKey, setSpecMinKey] = useState(searchParams.get("specMinKey") || "");
  const [specMinVal, setSpecMinVal] = useState(searchParams.get("specMinVal") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");

  // Refresh viewer-scoped config whenever user auth/admin role changes
  useEffect(() => {
    let cancelled = false;
    fetch("/api/config/marketplace", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d?.verticals && d?.categories) {
          setConfig(d);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.isAdmin]);

  const activeVerticalObj = useMemo(
    () => (vertical !== "all" ? config.verticals.find((v) => v.id === vertical) || null : null),
    [config.verticals, vertical]
  );

  const visibleCategories = useMemo(() => {
    if (vertical === "all") return config.categories;
    return config.categories.filter((c) => c.verticalId === vertical);
  }, [config.categories, vertical]);

  const activeCategoryObj = useMemo(
    () => (category !== "all" ? config.categories.find((c) => c.id === category) || null : null),
    [config.categories, category]
  );

  // Derived filterable spec fields for current category/vertical (category overrides vertical)
  const dynamicFilterFields = useMemo(() => {
    const targetVert = activeCategoryObj?.verticalId || (vertical !== "all" ? vertical : null);
    if (!targetVert || targetVert === "electronics") {
      if (category === "all") return [];
      return config.specFields
        .filter(
          (sf) =>
            sf.isActive &&
            sf.categoryId === category &&
            sf.fieldType === "select" &&
            sf.options.length > 0
        )
        .slice(0, 3);
    }
    const map = new Map<string, (typeof config.specFields)[number]>();
    for (const sf of config.specFields) {
      if (sf.isActive && sf.isFilterable && !sf.categoryId && sf.verticalId === targetVert) {
        map.set(sf.fieldKey, sf);
      }
    }
    if (category !== "all") {
      for (const sf of config.specFields) {
        if (sf.isActive && sf.isFilterable && sf.categoryId === category) {
          map.set(sf.fieldKey, sf);
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => a.sortOrder - b.sortOrder);
  }, [config.specFields, activeCategoryObj?.verticalId, vertical, category]);

  const dynamicSelectFields = dynamicFilterFields.filter(
    (f) => f.fieldType === "select" && f.options.length > 0
  );
  const dynamicNumericFields = dynamicFilterFields.filter(
    (f) => f.fieldType === "number" && (f.filterType === "min" || f.filterType === "max")
  );

  const showElectronicsControls = vertical === "electronics";
  const showInvoiceCheckbox =
    vertical === "electronics" || vertical === "furniture-home";
  const showWarrantyCheckbox = vertical === "electronics";
  const showQuickChips = vertical === "electronics";

  const multiVerticalVisible = config.verticals.length > 1;
  const searchPlaceholder =
    (activeVerticalObj?.config?.searchPlaceholder as string) ||
    (multiVerticalVisible
      ? "Search phones, laptops, sofas, cars, bikes, flats or city..."
      : "Search laptops, mobiles, desktops, TVs, fridges or city...");
  const priceStep =
    vertical === "properties" ? 50000 : vertical === "vehicles" ? 10000 : 1000;

  const parseNonNegWhole = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (trimmed === "") return null;
    if (!/^\d+$/.test(trimmed)) return NaN;
    const num = Number(trimmed);
    return Number.isSafeInteger(num) && num >= 0 ? num : NaN;
  };

  const minPriceParsed = parseNonNegWhole(minPrice);
  const maxPriceParsed = parseNonNegWhole(maxPrice);
  const minPriceInvalid = minPriceParsed !== null && Number.isNaN(minPriceParsed);
  const maxPriceInvalid = maxPriceParsed !== null && Number.isNaN(maxPriceParsed);
  const priceRangeInvalid =
    !minPriceInvalid &&
    !maxPriceInvalid &&
    minPriceParsed !== null &&
    maxPriceParsed !== null &&
    minPriceParsed > maxPriceParsed;

  const priceValidationError = minPriceInvalid
    ? "Minimum price must be a non-negative whole number."
    : maxPriceInvalid
      ? "Maximum price must be a non-negative whole number."
      : priceRangeInvalid
        ? "Minimum price cannot be greater than maximum price."
        : "";

  const buildParams = useCallback(() => {
    const sp = new URLSearchParams();
    if (city !== "All India" && city !== "All NCR") sp.set("city", city);
    if (vertical !== "all") sp.set("vertical", vertical);
    if (category !== "all") sp.set("category", category);
    if (transactionType) sp.set("transactionType", transactionType);
    if (q.trim()) sp.set("q", q.trim());
    if (billOnly) sp.set("bill", "true");
    if (warrantyOnly) sp.set("warranty", "true");
    if (emailVerifiedOnly) sp.set("emailVerified", "true");
    if (freshOnly) sp.set("fresh", "true");
    if (minPrice.trim() !== "" && /^\d+$/.test(minPrice.trim())) {
      sp.set("minPrice", minPrice.trim());
    }
    // Zero is a valid upper bound; blank is treated as unset
    if (maxPrice.trim() !== "" && /^\d+$/.test(maxPrice.trim())) {
      sp.set("maxPrice", maxPrice.trim());
    }
    if (storageFilter) sp.set("storage", storageFilter);
    if (ramFilter) sp.set("ram", ramFilter);
    if (minBattery) sp.set("minBattery", minBattery);
    if (specKey && specVal) {
      sp.set("specKey", specKey);
      sp.set("specVal", specVal);
    }
    if (specKey2 && specVal2) {
      sp.set("specKey2", specKey2);
      sp.set("specVal2", specVal2);
    }
    if (specMaxKey && specMaxVal.trim()) {
      sp.set("specMaxKey", specMaxKey);
      sp.set("specMaxVal", specMaxVal.trim());
    }
    if (specMinKey && specMinVal.trim()) {
      sp.set("specMinKey", specMinKey);
      sp.set("specMinVal", specMinVal.trim());
    }
    if (sort !== "newest") sp.set("sort", sort);
    return sp;
  }, [
    city,
    vertical,
    category,
    transactionType,
    q,
    billOnly,
    warrantyOnly,
    emailVerifiedOnly,
    freshOnly,
    minPrice,
    maxPrice,
    storageFilter,
    ramFilter,
    minBattery,
    specKey,
    specVal,
    specKey2,
    specVal2,
    specMaxKey,
    specMaxVal,
    specMinKey,
    specMinVal,
    sort,
  ]);

  const fetchListings = useCallback(async () => {
    if (priceValidationError) {
      setLoading(false);
      setFetchError(priceValidationError);
      return;
    }
    const seq = ++fetchSeqRef.current;
    setLoading(true);
    setFetchError("");
    try {
      const sp = buildParams();
      const apiParams = new URLSearchParams(sp);
      apiParams.set("sort", sort);

      const qs = sp.toString();
      window.history.replaceState(null, "", qs ? `/?${qs}` : "/");

      const res = await fetch(`/api/listings?${apiParams.toString()}`, {
        cache: "no-store",
      });
      if (seq !== fetchSeqRef.current) return;
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setFetchError(data.error || "Could not load listings right now.");
        return;
      }
      const data = await res.json();
      setListings(data.listings || []);
    } catch {
      if (seq !== fetchSeqRef.current) return;
      setFetchError("Network error while loading listings. Please retry.");
    } finally {
      if (seq === fetchSeqRef.current) setLoading(false);
    }
  }, [buildParams, sort, priceValidationError]);

  const applyCity = useCallback(
    (next: string, manual: boolean) => {
      if (manual && typeof window !== "undefined") {
        try {
          window.localStorage.setItem("nivaar_city", next);
          window.localStorage.setItem("nivaar_city_manual", "1");
        } catch {}
      }
      if (next.toLowerCase() === cityRef.current.toLowerCase()) {
        void fetchListings();
        return;
      }
      setLoading(true);
      setCity(next);
    },
    [fetchListings]
  );

  useEffect(() => {
    if (firstMountRef.current) {
      firstMountRef.current = false;
      if (!searchParams.get("city") && typeof window !== "undefined") {
        try {
          const saved = window.localStorage.getItem("nivaar_city");
          if (saved && saved !== "All India") {
            const norm = normalizeDetectedCity(saved);
            if (norm && norm.toLowerCase() !== cityRef.current.toLowerCase()) {
              setLoading(true);
              setCity(norm);
              return;
            }
          }
        } catch {}
      }
      if (buildParams().toString().length === 0) return;
    }
    setLoading(true);
    const timer = setTimeout(fetchListings, 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchListings, user?.id, buildParams]);

  // Listen for zero-prompt IP city auto-detection triggered right after login
  useEffect(() => {
    const onAutoCity = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      if (!detail) return;
      const norm = normalizeDetectedCity(detail);
      if (!norm) return;
      if (norm.toLowerCase() === cityRef.current.toLowerCase()) {
        showToast(`Showing listings in ${norm} — tap location to change`);
        return;
      }
      setLoading(true);
      setCity(norm);
      showToast(`Showing listings in ${norm} — tap location to change`);
    };
    window.addEventListener("nivaar:city-auto", onAutoCity);
    return () => window.removeEventListener("nivaar:city-auto", onAutoCity);
  }, [showToast]);

  const clearDynamicSpecs = () => {
    setStorageFilter("");
    setRamFilter("");
    setMinBattery("");
    setSpecKey("");
    setSpecVal("");
    setSpecKey2("");
    setSpecVal2("");
    setSpecMaxKey("");
    setSpecMaxVal("");
    setSpecMinKey("");
    setSpecMinVal("");
  };

  const handleVerticalSelect = (nextVert: string) => {
    if (nextVert === vertical) return;
    setLoading(true);
    setFetchError("");
    setVertical(nextVert);
    setCategory("all");
    setTransactionType("");
    setBillOnly(false);
    setWarrantyOnly(false);
    clearDynamicSpecs();
    // Immediately remove incompatible parameters from the URL bar
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams();
      if (city !== "All India" && city !== "All NCR") sp.set("city", city);
      if (nextVert !== "all") sp.set("vertical", nextVert);
      if (q.trim()) sp.set("q", q.trim());
      if (emailVerifiedOnly) sp.set("emailVerified", "true");
      if (freshOnly) sp.set("fresh", "true");
      if (minPrice.trim() !== "" && /^\d+$/.test(minPrice.trim())) sp.set("minPrice", minPrice.trim());
      if (maxPrice.trim() !== "" && /^\d+$/.test(maxPrice.trim())) sp.set("maxPrice", maxPrice.trim());
      if (sort !== "newest") sp.set("sort", sort);
      const qs = sp.toString();
      window.history.replaceState(null, "", qs ? `/?${qs}` : "/");
    }
  };

  const handleCategorySelect = (nextCat: string) => {
    if (nextCat === category) return;
    setLoading(true);
    setFetchError("");
    setCategory(nextCat);
    clearDynamicSpecs();
  };

  const handleToggleSave = async (id: string) => {
    if (!user) {
      openAuthModal("login");
      showToast("Log in to save listings");
      return;
    }
    try {
      const res = await fetch(`/api/listings/${id}/save`, { method: "POST" });
      if (!res.ok) {
        showToast("Could not update saved state");
        return;
      }
      const data = await res.json();
      setListings((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, isSaved: data.saved, likesCount: data.likesCount }
            : item
        )
      );
      showToast(data.saved ? "Saved to your dashboard" : "Removed from saved");
    } catch {
      showToast("Network error — try again");
    }
  };

  const resetFilters = () => {
    const alreadyDefault =
      !q &&
      city === "All India" &&
      vertical === "all" &&
      category === "all" &&
      !transactionType &&
      !billOnly &&
      !warrantyOnly &&
      !emailVerifiedOnly &&
      !freshOnly &&
      !minPrice &&
      !maxPrice &&
      !storageFilter &&
      !ramFilter &&
      !minBattery &&
      !specKey &&
      !specVal &&
      !specKey2 &&
      !specVal2 &&
      !specMaxVal &&
      !specMinVal &&
      sort === "newest";
    if (alreadyDefault) return;
    setLoading(true);
    setFetchError("");
    setQ("");
    setCity("All India");
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("nivaar_city", "All India");
        window.localStorage.setItem("nivaar_city_manual", "1");
      } catch {}
    }
    setVertical("all");
    setCategory("all");
    setTransactionType("");
    setBillOnly(false);
    setWarrantyOnly(false);
    setEmailVerifiedOnly(false);
    setFreshOnly(false);
    setMinPrice("");
    setMaxPrice("");
    clearDynamicSpecs();
    setSort("newest");
  };

  // Separate active search/filters from simple vertical/category browsing
  // so empty category inventory is never mislabeled as "no matching filters".
  const hasSearchOrFilters =
    q.trim().length > 0 ||
    (city !== "All India" && city !== "All NCR") ||
    Boolean(transactionType) ||
    billOnly ||
    warrantyOnly ||
    emailVerifiedOnly ||
    freshOnly ||
    minPrice.trim().length > 0 ||
    maxPrice.trim().length > 0 ||
    Boolean(storageFilter) ||
    Boolean(ramFilter) ||
    Boolean(minBattery) ||
    Boolean(specVal) ||
    Boolean(specVal2) ||
    Boolean(specMaxVal) ||
    Boolean(specMinVal);

  const hasFilters = hasSearchOrFilters || vertical !== "all" || category !== "all";

  const activeFilterCount = [
    billOnly,
    warrantyOnly,
    emailVerifiedOnly,
    freshOnly,
    Boolean(transactionType),
    minPrice.trim().length > 0,
    maxPrice.trim().length > 0,
    Boolean(storageFilter),
    Boolean(ramFilter),
    Boolean(minBattery),
    Boolean(specVal),
    Boolean(specVal2),
    Boolean(specMaxVal),
    Boolean(specMinVal),
    city !== "All India" && city !== "All NCR",
  ].filter(Boolean).length;

  const filterControls = (
    <div className="space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <label
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-medium transition ${
              freshOnly
                ? "bg-[#B9EA66] border-[#A6DB50] text-[#172522] font-semibold"
                : "border-[#CFD6CC] bg-white text-[#172522] hover:border-[#124B43]"
            }`}
          >
            <input
              type="checkbox"
              checked={freshOnly}
              onChange={(e) => {
                setLoading(true);
                setFreshOnly(e.target.checked);
              }}
            />
            <Zap className="w-3.5 h-3.5 text-[#124B43]" strokeWidth={2.2} />
            Fresh (&lt; 24h)
          </label>
          <label
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-medium transition ${
              emailVerifiedOnly
                ? "brand-pill border-[#124B43] font-semibold"
                : "border-[#CFD6CC] bg-white text-[#172522] hover:border-[#124B43]"
            }`}
          >
            <input
              type="checkbox"
              checked={emailVerifiedOnly}
              onChange={(e) => {
                setLoading(true);
                setEmailVerifiedOnly(e.target.checked);
              }}
            />
            Email Verified
          </label>
          {showInvoiceCheckbox && (
            <label
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-medium transition ${
                billOnly
                  ? "brand-pill border-[#124B43] font-semibold"
                  : "border-[#CFD6CC] bg-white text-[#172522] hover:border-[#124B43]"
              }`}
            >
              <input
                type="checkbox"
                checked={billOnly}
                onChange={(e) => {
                  setLoading(true);
                  setBillOnly(e.target.checked);
                }}
              />
              Invoice Declared
            </label>
          )}
          {showWarrantyCheckbox && (
            <label
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-medium transition ${
                warrantyOnly
                  ? "brand-pill border-[#124B43] font-semibold"
                  : "border-[#CFD6CC] bg-white text-[#172522] hover:border-[#124B43]"
              }`}
            >
              <input
                type="checkbox"
                checked={warrantyOnly}
                onChange={(e) => {
                  setLoading(true);
                  setWarrantyOnly(e.target.checked);
                }}
              />
              Under Warranty
            </label>
          )}
        </div>

        {/* Min / Max Price Inputs + Sort */}
        <div className="flex flex-col sm:items-end gap-1 text-[13px]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                inputMode="numeric"
                value={minPrice}
                onChange={(e) => {
                  const val = e.target.value;
                  setMinPrice(val);
                  if (val.trim() === "" || /^\d+$/.test(val.trim())) {
                    setLoading(true);
                  }
                }}
                placeholder="Min ₹"
                aria-label="Minimum price in rupees"
                aria-invalid={minPriceInvalid || priceRangeInvalid}
                className={`w-[100px] px-2.5 py-1.5 rounded-[10px] border bg-white text-[#172522] tabular-nums focus:outline-none ${
                  minPriceInvalid || priceRangeInvalid
                    ? "border-rose-500 focus:border-rose-600"
                    : "border-[#CFD6CC] focus:border-[#124B43]"
                }`}
              />
              <span className="text-[#667570]">–</span>
              <input
                type="text"
                inputMode="numeric"
                value={maxPrice}
                onChange={(e) => {
                  const val = e.target.value;
                  setMaxPrice(val);
                  if (val.trim() === "" || /^\d+$/.test(val.trim())) {
                    setLoading(true);
                  }
                }}
                placeholder="Max ₹"
                aria-label="Maximum price in rupees"
                aria-invalid={maxPriceInvalid || priceRangeInvalid}
                className={`w-[104px] px-2.5 py-1.5 rounded-[10px] border bg-white text-[#172522] tabular-nums focus:outline-none ${
                  maxPriceInvalid || priceRangeInvalid
                    ? "border-rose-500 focus:border-rose-600"
                    : "border-[#CFD6CC] focus:border-[#124B43]"
                }`}
              />
            </div>
            <select
              value={sort}
              onChange={(e) => {
                setLoading(true);
                setSort(e.target.value);
              }}
              aria-label="Sort listings"
              className="px-3 py-1.5 rounded-[10px] border border-[#CFD6CC] bg-white text-[#172522] font-medium focus:outline-none focus:border-[#124B43]"
            >
              <option value="newest">Newest first</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
          {priceValidationError && (
            <p role="alert" className="text-[11px] font-medium text-rose-600">
              {priceValidationError}
            </p>
          )}
        </div>
      </div>

      {/* Transaction Type Pills (when vertical supports >1, e.g. Properties: Sale/Rent/Lease/PG) */}
      {activeVerticalObj && activeVerticalObj.transactionTypes.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[12px]">
          <span className="font-semibold text-[#53615D] pr-1">Listing type:</span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setTransactionType("");
            }}
            className={`px-3 py-1 rounded-full border font-medium transition ${
              !transactionType
                ? "bg-[#124B43] text-white border-[#124B43]"
                : "bg-white text-[#172522] border-[#CFD6CC] hover:border-[#124B43]"
            }`}
          >
            All Types
          </button>
          {activeVerticalObj.transactionTypes.map((tx) => (
            <button
              key={tx}
              type="button"
              onClick={() => {
                setLoading(true);
                setTransactionType(tx);
              }}
              className={`px-3 py-1 rounded-full border font-medium transition ${
                transactionType === tx
                  ? "bg-[#124B43] text-white border-[#124B43]"
                  : "bg-white text-[#172522] border-[#CFD6CC] hover:border-[#124B43]"
              }`}
            >
              {TX_LABELS[tx] || tx}
            </button>
          ))}
        </div>
      )}

      {/* Dynamic Category / Vertical Filters */}
      {(dynamicSelectFields.length > 0 ||
        dynamicNumericFields.length > 0 ||
        (showElectronicsControls && (category === "phones" || category === "laptops"))) && (
        <div className="flex flex-wrap items-center gap-2 pt-1 text-[13px]">
          <span className="text-[12px] font-semibold text-[#53615D]">
            {activeCategoryObj?.shortLabel || activeVerticalObj?.shortLabel} filters:
          </span>

          {showElectronicsControls && (category === "phones" || category === "laptops") && (
            <select
              aria-label="Filter by storage"
              value={storageFilter}
              onChange={(e) => {
                setLoading(true);
                setStorageFilter(e.target.value);
              }}
              className={`px-2.5 py-1.5 rounded-[10px] border text-[13px] focus:outline-none focus:border-[#124B43] ${
                storageFilter
                  ? "border-[#124B43] bg-[#E9F1EE] text-[#124B43] font-semibold"
                  : "border-[#CFD6CC] bg-white text-[#172522]"
              }`}
            >
              <option value="">All Storage</option>
              <option value="128GB">128GB</option>
              <option value="256GB">256GB</option>
              <option value="512GB">512GB</option>
              <option value="1TB">1TB</option>
            </select>
          )}

          {showElectronicsControls && category === "laptops" && (
            <select
              aria-label="Filter by RAM"
              value={ramFilter}
              onChange={(e) => {
                setLoading(true);
                setRamFilter(e.target.value);
              }}
              className={`px-2.5 py-1.5 rounded-[10px] border text-[13px] focus:outline-none focus:border-[#124B43] ${
                ramFilter
                  ? "border-[#124B43] bg-[#E9F1EE] text-[#124B43] font-semibold"
                  : "border-[#CFD6CC] bg-white text-[#172522]"
              }`}
            >
              <option value="">All RAM</option>
              <option value="8GB">8GB</option>
              <option value="16GB">16GB</option>
              <option value="32GB">32GB</option>
            </select>
          )}

          {showElectronicsControls && (category === "phones" || category === "laptops") && (
            <select
              aria-label="Filter by minimum battery health"
              value={minBattery}
              onChange={(e) => {
                setLoading(true);
                setMinBattery(e.target.value);
              }}
              className={`px-2.5 py-1.5 rounded-[10px] border text-[13px] focus:outline-none focus:border-[#124B43] ${
                minBattery
                  ? "border-[#124B43] bg-[#E9F1EE] text-[#124B43] font-semibold"
                  : "border-[#CFD6CC] bg-white text-[#172522]"
              }`}
            >
              <option value="">Any Battery %</option>
              <option value="80">80%+ Battery</option>
              <option value="85">85%+ Battery</option>
              <option value="90">90%+ Battery</option>
              <option value="95">95%+ Battery</option>
            </select>
          )}

          {dynamicSelectFields.slice(0, 2).map((field, idx) => {
            const isSlot1 = idx === 0;
            const currentVal = isSlot1
              ? specKey === field.fieldKey
                ? specVal
                : ""
              : specKey2 === field.fieldKey
                ? specVal2
                : "";
            return (
              <select
                key={field.fieldKey}
                aria-label={`Filter by ${field.label}`}
                value={currentVal}
                onChange={(e) => {
                  setLoading(true);
                  const val = e.target.value;
                  if (isSlot1) {
                    setSpecKey(val ? field.fieldKey : "");
                    setSpecVal(val);
                  } else {
                    setSpecKey2(val ? field.fieldKey : "");
                    setSpecVal2(val);
                  }
                }}
                className={`px-2.5 py-1.5 rounded-[10px] border text-[13px] max-w-[220px] focus:outline-none focus:border-[#124B43] ${
                  currentVal
                    ? "border-[#124B43] bg-[#E9F1EE] text-[#124B43] font-semibold"
                    : "border-[#CFD6CC] bg-white text-[#172522]"
                }`}
              >
                <option value="">All {field.label}</option>
                {field.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            );
          })}

          {dynamicNumericFields.slice(0, 2).map((field) => {
            const isMax = field.filterType === "max";
            const currentVal = isMax
              ? specMaxKey === field.fieldKey
                ? specMaxVal
                : ""
              : specMinKey === field.fieldKey
                ? specMinVal
                : "";
            return (
              <input
                key={field.fieldKey}
                type="number"
                min={0}
                inputMode="numeric"
                value={currentVal}
                onChange={(e) => {
                  setLoading(true);
                  const val = e.target.value;
                  if (isMax) {
                    setSpecMaxKey(val ? field.fieldKey : "");
                    setSpecMaxVal(val);
                  } else {
                    setSpecMinKey(val ? field.fieldKey : "");
                    setSpecMinVal(val);
                  }
                }}
                placeholder={`${isMax ? "Max" : "Min"} ${field.unit || field.label}`}
                aria-label={`${isMax ? "Maximum" : "Minimum"} ${field.label}`}
                className={`w-[126px] px-2.5 py-1.5 rounded-[10px] border text-[13px] tabular-nums focus:outline-none focus:border-[#124B43] ${
                  currentVal
                    ? "border-[#124B43] bg-[#E9F1EE] text-[#124B43] font-semibold"
                    : "border-[#CFD6CC] bg-white text-[#172522]"
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );

  const handleDetectLocation = async () => {
    setDetectingLoc(true);
    const applyDetected = (detected: string, label: string) => {
      const norm = normalizeDetectedCity(detected);
      if (!norm) {
        showToast("Could not detect your city — please pick one manually.");
        return;
      }
      applyCity(norm, true);
      showToast(`Showing all listings in ${norm}${label}`);
    };

    try {
      const ipRes = await fetch("/api/location/detect", { cache: "no-store" });
      if (ipRes.ok) {
        const data = await ipRes.json();
        if (data.city) {
          applyDetected(data.city, "");
          return;
        }
      }

      if (typeof navigator !== "undefined" && navigator.geolocation) {
        const coords = await new Promise<GeolocationCoordinates | null>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve(pos.coords),
            () => resolve(null),
            { enableHighAccuracy: false, timeout: 3500, maximumAge: 300000 }
          );
        });
        if (coords) {
          const res = await fetch(
            `/api/location/detect?lat=${coords.latitude}&lon=${coords.longitude}`,
            { cache: "no-store" }
          );
          if (res.ok) {
            const data = await res.json();
            if (data.city) {
              applyDetected(
                data.city,
                data.locality ? ` (detected near ${data.locality})` : ""
              );
              return;
            }
          }
        }
      }

      showToast("Couldn't auto-detect your city. Select it from the dropdown.");
    } catch {
      showToast("Location check failed. Select your city manually.");
    } finally {
      setDetectingLoc(false);
    }
  };

  useEffect(() => {
    if (searchParams.get("city")) return;
    try {
      const saved = window.localStorage.getItem("nivaar_city");
      if (saved) setCity(saved);
    } catch {}
  }, [searchParams]);

  return (
    <div className="max-w-[1240px] mx-auto px-4 py-3.5 sm:py-4 space-y-4">
      {/* Compact Brand Hero */}
      <section className="card-surface px-4 py-3.5 sm:px-6 sm:py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="font-heading text-[22px] sm:text-[26px] font-extrabold text-[#172522] tracking-tight leading-tight">
            Buy &amp; sell marketplace
          </h1>
          <p className="text-[14px] text-[#4B5C57]">
            {multiVerticalVisible
              ? "Email-verified individual owners across India — electronics, furniture, vehicles & properties. Zero dealers, zero promoted ads."
              : "Direct from email-verified individual owners across India. Zero dealers, zero promoted ads."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => feedRef.current?.scrollIntoView({ behavior: "smooth" })}
            className="brand-btn px-4 py-2 rounded-[10px] text-[13px] sm:text-[14px]"
          >
            Explore Listings
          </button>
          <Link
            href="/sell"
            className="brand-outline px-4 py-2 rounded-[10px] text-[13px] sm:text-[14px]"
          >
            Post a Listing
          </Link>
        </div>
      </section>

      {/* Search + Location + Vertical & Category Strip */}
      <section className="space-y-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchListings();
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 card-surface p-1.5"
        >
          <div className="flex-1 flex items-center min-w-0 px-2">
            <Search className="w-[18px] h-[18px] text-[#667570] shrink-0" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label="Search marketplace listings"
              className="flex-1 bg-transparent px-2.5 py-1.5 text-[14px] text-[#172522] placeholder-[#667570] focus:outline-none min-w-0"
            />
            {q && (
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setQ("");
                }}
                aria-label="Clear search"
                className="p-1.5 rounded-full text-[#667570] hover:bg-[#EFF2EB]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 border-t sm:border-t-0 sm:border-l border-[#E3E7DF] pt-1.5 sm:pt-0 sm:pl-2">
            <div className="flex-1 sm:flex-none flex items-center text-[13px] font-medium text-[#172522] px-1">
              <CitySelect
                variant="inline"
                value={city}
                allowAllIndia
                onUseCurrentLocation={handleDetectLocation}
                detectingLocation={detectingLoc}
                onChange={(next) => applyCity(next, true)}
                ariaLabel="Select city in India"
              />
            </div>
            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={detectingLoc}
              title="Detect my city (exact GPS is never saved)"
              aria-label="Detect my city"
              className="p-2 rounded-lg text-[#124B43] hover:bg-[#E9F1EE] transition shrink-0"
            >
              <LocateFixed
                className={`w-4 h-4 ${detectingLoc ? "animate-pulse" : ""}`}
              />
            </button>
            <button
              type="submit"
              className="brand-btn px-4 py-2 rounded-[10px] text-[13px] sm:text-[14px] shrink-0"
            >
              Search
            </button>
          </div>
        </form>

        {/* Vertical Switcher (only shown when >1 vertical is visible to the current viewer) */}
        {multiVerticalVisible && (
          <div
            className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-0.5 max-w-full"
            role="tablist"
            aria-label="Marketplace verticals"
          >
            <button
              type="button"
              role="tab"
              aria-selected={vertical === "all"}
              onClick={() => handleVerticalSelect("all")}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border text-[13px] whitespace-nowrap transition shrink-0 ${
                vertical === "all"
                  ? "bg-[#124B43] text-white border-[#124B43] font-semibold"
                  : "bg-white text-[#172522] border-[#CFD6CC] hover:border-[#124B43] font-medium"
              }`}
            >
              <LayoutGrid className="w-4 h-4 shrink-0" strokeWidth={2} />
              All Marketplace
            </button>
            {config.verticals.map((v) => {
              const active = vertical === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleVerticalSelect(v.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border text-[13px] whitespace-nowrap transition shrink-0 ${
                    active
                      ? "bg-[#124B43] text-white border-[#124B43] font-semibold"
                      : "bg-white text-[#172522] border-[#CFD6CC] hover:border-[#124B43] font-medium"
                  }`}
                >
                  <IconByKey iconKey={v.iconKey} className="w-4 h-4 shrink-0" strokeWidth={2} />
                  <span>{v.label}</span>
                  {v.rolloutStage === "admin_only" && (
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                        active
                          ? "bg-[#B9EA66] text-[#172522]"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      Admin Only
                    </span>
                  )}
                  {v.rolloutStage === "beta" && (
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                        active
                          ? "bg-[#B9EA66] text-[#172522]"
                          : "bg-[#E9F1EE] text-[#124B43]"
                      }`}
                    >
                      Beta
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Dynamic Category Icon Row */}
          <div
            className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-0.5 max-w-full"
            role="tablist"
            aria-label="Product categories"
          >
            <button
              type="button"
              role="tab"
              aria-selected={category === "all"}
              onClick={() => handleCategorySelect("all")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[13px] whitespace-nowrap transition shrink-0 ${
                category === "all"
                  ? "bg-[#124B43] text-white border-[#124B43] font-semibold"
                  : "bg-white text-[#172522] border-[#E3E7DF] hover:border-[#124B43] font-medium"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" strokeWidth={1.9} />
              <span>
                {activeVerticalObj ? `All ${activeVerticalObj.shortLabel}` : "All Categories"}
              </span>
            </button>
            {visibleCategories.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleCategorySelect(cat.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[13px] whitespace-nowrap transition shrink-0 ${
                    active
                      ? "bg-[#124B43] text-white border-[#124B43] font-semibold"
                      : "bg-white text-[#172522] border-[#E3E7DF] hover:border-[#124B43] font-medium"
                  }`}
                >
                  <IconByKey iconKey={cat.iconKey} className="w-3.5 h-3.5 shrink-0" strokeWidth={1.9} />
                  <span>{cat.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <ul className="hidden xl:flex items-center gap-3 text-[12px] text-[#53615D]">
            {["Email-verified owners", "No dealers", "No promoted ads"].map((t) => (
              <li key={t} className="inline-flex items-center gap-1 font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-[#124B43]" />
                {t}
              </li>
            ))}
          </ul>
        </div>

        {/* Direct Quick Subcategory Chips (Electronics) */}
        {showQuickChips && (
          <div
            className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5 max-w-full"
            aria-label="Popular device types"
          >
            <span className="text-[12px] font-medium text-[#667570] pr-1 shrink-0">
              Quick:
            </span>
            {QUICK_SUBCATEGORIES.map((sub) => {
              const active =
                category === sub.category &&
                specKey === sub.specKey &&
                specVal === sub.specVal;
              return (
                <button
                  key={sub.label}
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    setFetchError("");
                    if (active) {
                      setSpecKey("");
                      setSpecVal("");
                    } else {
                      setCategory(sub.category);
                      setSpecKey(sub.specKey);
                      setSpecVal(sub.specVal);
                    }
                  }}
                  className={`px-2.5 py-1 rounded-md text-[12px] whitespace-nowrap transition shrink-0 border ${
                    active
                      ? "bg-[#E9F1EE] border-[#124B43] text-[#124B43] font-semibold"
                      : "bg-[#F7F8F4] border-[#E3E7DF] text-[#4B5C57] hover:border-[#124B43] hover:text-[#172522]"
                  }`}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Main Listing Feed */}
      <section ref={feedRef} id="marketplace-feed" className="space-y-3 scroll-mt-28">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <h2 className="font-heading text-[18px] sm:text-[20px] font-bold text-[#172522] tracking-tight">
              {city === "All India" || city === "All NCR"
                ? "Available across India"
                : `Available in ${city}`}
            </h2>
            <span className="text-[13px] text-[#53615D] tabular-nums">
              {loading
                ? "Updating..."
                : `${listings.length} ${listings.length === 1 ? "listing" : "listings"}`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[13px] font-semibold text-[#124B43] hover:underline px-2 py-1"
              >
                Reset filters
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="md:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#CFD6CC] bg-white text-[13px] font-semibold text-[#172522]"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
              {activeFilterCount > 0 && (
                <span className="px-1.5 rounded-full bg-[#124B43] text-white text-[11px]">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Desktop filters */}
        <div className="hidden md:block pb-2.5 border-b border-[#E3E7DF]">
          {filterControls}
        </div>

        {/* Mobile collapsible filters */}
        {mobileFiltersOpen && (
          <div className="md:hidden card-surface p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[#172522]">
                Filter &amp; Sort
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="p-1 rounded-full hover:bg-[#EFF2EB]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {filterControls}
          </div>
        )}

        {/* Error state with Retry (suppresses simultaneous empty state) */}
        {fetchError && (
          <div
            role="alert"
            className="card-surface border-rose-200 bg-rose-50 p-4 flex flex-wrap items-center justify-between gap-3 text-[13px] text-rose-800"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{fetchError}</span>
            </div>
            <div className="flex items-center gap-2">
              {priceValidationError && (
                <button
                  type="button"
                  onClick={() => {
                    setMinPrice("");
                    setMaxPrice("");
                    setFetchError("");
                    setLoading(true);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-white border border-rose-300 font-semibold text-rose-800 hover:bg-rose-100"
                >
                  Clear price range
                </button>
              )}
              {!priceValidationError && (
                <button
                  type="button"
                  onClick={fetchListings}
                  className="px-3.5 py-1.5 rounded-lg bg-white border border-rose-300 font-semibold text-rose-800 hover:bg-rose-100"
                >
                  Retry
                </button>
              )}
            </div>
          </div>
        )}

        {/* Skeletons / Cards / Differentiated Empty vs Filtered Zero-Results State */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <ListingSkeleton key={i} />
            ))}
          </div>
        ) : fetchError ? null : listings.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {listings.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                onToggleSave={handleToggleSave}
              />
            ))}
          </div>
        ) : hasSearchOrFilters ? (
          <div className="card-surface py-14 px-4 text-center space-y-3">
            <div className="font-heading text-[18px] font-bold text-[#172522]">
              {city !== "All India" && city !== "All NCR"
                ? `No matching listings in ${city}`
                : "No listings match your current filters"}
            </div>
            <p className="text-[14px] text-[#53615D] max-w-md mx-auto">
              {city !== "All India" && city !== "All NCR"
                ? `Try viewing listings across India, broadening your search term, or adjusting filters.`
                : "Try broadening your search term, adjusting the price range, or clearing active filters."}
            </p>
            <div className="flex flex-wrap justify-center gap-2.5 pt-1">
              {city !== "All India" && city !== "All NCR" && (
                <button
                  type="button"
                  onClick={() => applyCity("All India", true)}
                  className="brand-btn px-5 py-2.5 rounded-[10px] text-[14px]"
                >
                  View All India listings
                </button>
              )}
              <button
                type="button"
                onClick={resetFilters}
                className={
                  city !== "All India" && city !== "All NCR"
                    ? "brand-outline px-5 py-2.5 rounded-[10px] text-[14px]"
                    : "brand-btn px-5 py-2.5 rounded-[10px] text-[14px]"
                }
              >
                Reset filters
              </button>
            </div>
          </div>
        ) : (
          <div className="card-surface py-14 px-4 text-center space-y-3">
            <div className="font-heading text-[18px] font-bold text-[#172522]">
              {activeCategoryObj
                ? `No listings in ${activeCategoryObj.label} yet`
                : activeVerticalObj
                  ? `No listings in ${activeVerticalObj.label} yet`
                  : "Be the first to list on Nivaar"}
            </div>
            <p className="text-[14px] text-[#53615D] max-w-md mx-auto">
              {activeCategoryObj || activeVerticalObj
                ? "This category is live and waiting for genuine direct-owner listings. Post the first one or browse all categories."
                : "Nivaar Marketplace is open for genuine listings from email-verified individual owners."}
            </p>
            <div className="flex flex-wrap justify-center gap-2.5 pt-1">
              {(activeCategoryObj || activeVerticalObj) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="brand-outline px-5 py-2.5 rounded-[10px] text-[14px]"
                >
                  Browse All Categories
                </button>
              )}
              <Link
                href="/sell"
                className="brand-btn px-5 py-2.5 rounded-[10px] text-[14px]"
              >
                Post a Listing
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
