"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Camera,
  Cpu,
  Gamepad2,
  Headphones,
  Laptop,
  LayoutGrid,
  LocateFixed,
  Monitor,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Tv,
  X,
  Zap,
} from "lucide-react";
import { CATEGORIES, normalizeDetectedCity } from "@/lib/constants";
import { getSpecFieldsForCategory } from "@/lib/categorySpecs";
import type { ListingDTO } from "@/lib/types";
import { ListingCard } from "./ListingCard";
import { CitySelect } from "./CitySelect";
import { useApp } from "./AppProvider";

const ICON_MAP: Record<
  string,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  all: LayoutGrid,
  phones: Smartphone,
  laptops: Laptop,
  pc: Cpu,
  desktops: Monitor,
  audio: Headphones,
  cameras: Camera,
  gaming: Gamepad2,
  appliances: Tv,
};

const EXPLORE_TILES = [
  { id: "all", label: "All Tech" },
  ...CATEGORIES.map((c) => ({ id: c.id, label: c.shortLabel })),
];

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
}: {
  initialListings: ListingDTO[];
}) {
  const searchParams = useSearchParams();
  const { user, openAuthModal, showToast } = useApp();
  const feedRef = useRef<HTMLElement>(null);
  const firstMountRef = useRef(true);
  const fetchSeqRef = useRef(0);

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
  const [category, setCategory] = useState(searchParams.get("category") || "all");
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
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");

  const priceValidationError = (() => {
    const min = minPrice.trim() !== "" ? Number(minPrice) : null;
    const max = maxPrice.trim() !== "" ? Number(maxPrice) : null;
    if (min !== null && (Number.isNaN(min) || min < 0)) {
      return "Minimum price cannot be negative.";
    }
    if (max !== null && (Number.isNaN(max) || max < 0)) {
      return "Maximum price cannot be negative.";
    }
    if (min !== null && max !== null && min > max) {
      return "Minimum price cannot be greater than maximum price.";
    }
    return "";
  })();

  // Selectable category-specific filters derived from existing product spec schema
  const categorySelectSpecs =
    category !== "all"
      ? getSpecFieldsForCategory(category).filter((f) => f.type === "select" && f.options?.length)
      : [];

  const buildParams = useCallback(() => {
    const sp = new URLSearchParams();
    if (city !== "All India" && city !== "All NCR") sp.set("city", city);
    if (category !== "all") sp.set("category", category);
    if (q.trim()) sp.set("q", q.trim());
    if (billOnly) sp.set("bill", "true");
    if (warrantyOnly) sp.set("warranty", "true");
    if (emailVerifiedOnly) sp.set("emailVerified", "true");
    if (freshOnly) sp.set("fresh", "true");
    if (minPrice.trim() && Number(minPrice) >= 0) sp.set("minPrice", minPrice.trim());
    if (maxPrice.trim() && Number(maxPrice) > 0) sp.set("maxPrice", maxPrice.trim());
    if (storageFilter) sp.set("storage", storageFilter);
    if (ramFilter) sp.set("ram", ramFilter);
    if (minBattery) sp.set("minBattery", minBattery);
    if (category !== "all" && specKey && specVal) {
      sp.set("specKey", specKey);
      sp.set("specVal", specVal);
    }
    if (sort !== "newest") sp.set("sort", sort);
    return sp;
  }, [
    city,
    category,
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
      if (seq !== fetchSeqRef.current) return; // Ignore stale response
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
        // City is unchanged — avoid leaving loading stuck waiting for an effect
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
      // Restore saved/auto-detected city if URL doesn't specify one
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

  const handleCategorySelect = (nextCat: string) => {
    if (nextCat === category) return;
    setLoading(true);
    setFetchError("");
    setCategory(nextCat);
    setStorageFilter("");
    setRamFilter("");
    setMinBattery("");
    setSpecKey("");
    setSpecVal("");
  };

  const handleToggleSave = async (id: string) => {
    if (!user) {
      openAuthModal("login");
      showToast("Log in to save gadgets");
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
      category === "all" &&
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
      sort === "newest";
    if (alreadyDefault) return;
    // Synchronously set loading=true so skeletons show instead of empty-state flicker!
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
    setCategory("all");
    setBillOnly(false);
    setWarrantyOnly(false);
    setEmailVerifiedOnly(false);
    setFreshOnly(false);
    setMinPrice("");
    setMaxPrice("");
    setStorageFilter("");
    setRamFilter("");
    setMinBattery("");
    setSpecKey("");
    setSpecVal("");
    setSort("newest");
  };

  const hasFilters =
    q.trim().length > 0 ||
    (city !== "All India" && city !== "All NCR") ||
    category !== "all" ||
    billOnly ||
    warrantyOnly ||
    emailVerifiedOnly ||
    freshOnly ||
    minPrice.trim().length > 0 ||
    maxPrice.trim().length > 0 ||
    Boolean(storageFilter) ||
    Boolean(ramFilter) ||
    Boolean(minBattery) ||
    Boolean(specVal);

  const activeFilterCount = [
    billOnly,
    warrantyOnly,
    emailVerifiedOnly,
    freshOnly,
    minPrice.trim().length > 0,
    maxPrice.trim().length > 0,
    Boolean(storageFilter),
    Boolean(ramFilter),
    Boolean(minBattery),
    Boolean(specVal),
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
        </div>

        {/* Min / Max Price Inputs + Sort */}
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={0}
              step={1000}
              inputMode="numeric"
              value={minPrice}
              onChange={(e) => {
                setLoading(true);
                setMinPrice(e.target.value);
              }}
              placeholder="Min ₹"
              aria-label="Minimum price in rupees"
              className="w-[92px] px-2.5 py-1.5 rounded-[10px] border border-[#CFD6CC] bg-white text-[#172522] tabular-nums focus:outline-none focus:border-[#124B43]"
            />
            <span className="text-[#667570]">–</span>
            <input
              type="number"
              min={0}
              step={1000}
              inputMode="numeric"
              value={maxPrice}
              onChange={(e) => {
                setLoading(true);
                setMaxPrice(e.target.value);
              }}
              placeholder="Max ₹"
              aria-label="Maximum price in rupees"
              className="w-[96px] px-2.5 py-1.5 rounded-[10px] border border-[#CFD6CC] bg-white text-[#172522] tabular-nums focus:outline-none focus:border-[#124B43]"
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
      </div>

      {/* Category-Specific Filters (incl. common Smartphone & Laptop filters) */}
      {(categorySelectSpecs.length > 0 || category === "phones" || category === "laptops") && (
        <div className="flex flex-wrap items-center gap-2 pt-1 text-[13px]">
          <span className="text-[12px] font-semibold text-[#53615D]">
            {CATEGORIES.find((c) => c.id === category)?.shortLabel} filters:
          </span>

          {(category === "phones" || category === "laptops") && (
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

          {category === "laptops" && (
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

          {(category === "phones" || category === "laptops") && (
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

          {categorySelectSpecs.slice(0, 3).map((field) => {
            const isSelectedField = specKey === field.key;
            return (
              <select
                key={field.key}
                aria-label={`Filter by ${field.label}`}
                value={isSelectedField ? specVal : ""}
                onChange={(e) => {
                  setLoading(true);
                  const val = e.target.value;
                  if (!val) {
                    setSpecKey("");
                    setSpecVal("");
                  } else {
                    setSpecKey(field.key);
                    setSpecVal(val);
                  }
                }}
                className={`px-2.5 py-1.5 rounded-[10px] border text-[13px] max-w-[230px] focus:outline-none focus:border-[#124B43] ${
                  isSelectedField && specVal
                    ? "border-[#124B43] bg-[#E9F1EE] text-[#124B43] font-semibold"
                    : "border-[#CFD6CC] bg-white text-[#172522]"
                }`}
              >
                <option value="">All {field.label}</option>
                {field.options?.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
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
      // 1) Try instant Vercel edge IP geo lookup first (~100ms, no GPS wait)
      const ipRes = await fetch("/api/location/detect", { cache: "no-store" });
      if (ipRes.ok) {
        const data = await ipRes.json();
        if (data.city) {
          applyDetected(data.city, "");
          return;
        }
      }

      // 2) Fallback: coarse Wi-Fi/cell geolocation (fast indoor lock, 3.5s cap)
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
      {/* Compact Brand Hero — tightened so product cards appear sooner */}
      <section className="card-surface px-4 py-3.5 sm:px-6 sm:py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="font-heading text-[22px] sm:text-[26px] font-extrabold text-[#172522] tracking-tight leading-tight">
            Buy &amp; sell marketplace
          </h1>
          <p className="text-[14px] text-[#4B5C57]">
            Pre-owned electronics from verified owners across India. Zero dealers, zero ads.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => feedRef.current?.scrollIntoView({ behavior: "smooth" })}
            className="brand-btn px-4 py-2 rounded-[10px] text-[13px] sm:text-[14px]"
          >
            Explore Gadgets
          </button>
          <Link
            href="/sell"
            className="brand-outline px-4 py-2 rounded-[10px] text-[13px] sm:text-[14px]"
          >
            Sell Your Gadget
          </Link>
        </div>
      </section>

      {/* Search + Location + Category Strip */}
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
              placeholder="Search laptops, mobiles, desktops, TVs, fridges or sector..."
              aria-label="Search pre-owned electronics"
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

        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Category Icon Row */}
          <div
            className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-0.5 max-w-full"
            role="tablist"
            aria-label="Product categories"
          >
            {EXPLORE_TILES.map((tile) => {
              const Icon = ICON_MAP[tile.id] || LayoutGrid;
              const active = category === tile.id;
              return (
                <button
                  key={tile.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleCategorySelect(tile.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[13px] whitespace-nowrap transition shrink-0 ${
                    active
                      ? "bg-[#124B43] text-white border-[#124B43] font-semibold"
                      : "bg-white text-[#172522] border-[#E3E7DF] hover:border-[#124B43] font-medium"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.9} />
                  <span>{tile.label}</span>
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

        {/* Direct Quick Subcategory Chips (Keyboard, Mouse, Headphones, TV, Fridge, etc.) */}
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

        {/* Error state with Retry */}
        {fetchError && (
          <div className="card-surface border-rose-200 bg-rose-50 p-4 flex flex-wrap items-center justify-between gap-3 text-[13px] text-rose-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{fetchError}</span>
            </div>
            <button
              type="button"
              onClick={fetchListings}
              className="px-3.5 py-1.5 rounded-lg bg-white border border-rose-300 font-semibold text-rose-800 hover:bg-rose-100"
            >
              Retry
            </button>
          </div>
        )}

        {/* Skeletons / Cards / Empty State (zero flicker during filter resets) */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <ListingSkeleton key={i} />
            ))}
          </div>
        ) : listings.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {listings.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                onToggleSave={handleToggleSave}
              />
            ))}
          </div>
        ) : (
          <div className="card-surface py-14 px-4 text-center space-y-3">
            <div className="font-heading text-[18px] font-bold text-[#172522]">
              {city !== "All India" && city !== "All NCR" && listings.length === 0
                ? `No listings in ${city} yet`
                : hasFilters
                  ? "No gadgets match your current filters"
                  : "Be the first to list in India"}
            </div>
            <p className="text-[14px] text-[#53615D] max-w-md mx-auto">
              {city !== "All India" && city !== "All NCR"
                ? `We don't have active listings matching your search in ${city} right now. Browse listings across India or post the first gadget in ${city}!`
                : hasFilters
                  ? "Try broadening your search term, adjusting the price range, or resetting filters."
                  : "Nivaar is ready for genuine pre-owned electronics from individual owners."}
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
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="brand-outline px-5 py-2.5 rounded-[10px] text-[14px]"
                >
                  Reset filters
                </button>
              )}
              <Link
                href="/sell"
                className={
                  city !== "All India" && city !== "All NCR"
                    ? "brand-outline px-5 py-2.5 rounded-[10px] text-[14px]"
                    : "brand-btn px-5 py-2.5 rounded-[10px] text-[14px]"
                }
              >
                Sell Your Gadget
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
