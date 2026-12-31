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
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  X,
  Zap,
} from "lucide-react";
import { CATEGORIES, NCR_CITIES, formatINR } from "@/lib/constants";
import type { ListingDTO } from "@/lib/types";
import { ListingCard } from "./ListingCard";
import { useApp } from "./AppProvider";

const ICON_MAP: Record<
  string,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  all: LayoutGrid,
  phones: Smartphone,
  laptops: Laptop,
  pc: Cpu,
  audio: Headphones,
  cameras: Camera,
  gaming: Gamepad2,
};

const EXPLORE_TILES = [
  { id: "all", label: "All Tech" },
  ...CATEGORIES.map((c) => ({ id: c.id, label: c.shortLabel })),
];

function ListingSkeleton() {
  return (
    <div className="card-surface overflow-hidden flex flex-col p-2.5 space-y-3">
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

  const [listings, setListings] = useState<ListingDTO[]>(initialListings);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Restore active filters cleanly from URL search params (preserves state on Back navigation)
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [city, setCity] = useState(searchParams.get("city") || "All NCR");
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const [billOnly, setBillOnly] = useState(searchParams.get("bill") === "true");
  const [warrantyOnly, setWarrantyOnly] = useState(
    searchParams.get("warranty") === "true"
  );
  const [aadhaarOnly, setAadhaarOnly] = useState(
    searchParams.get("aadhaar") === "true"
  );
  const [freshOnly, setFreshOnly] = useState(searchParams.get("fresh") === "true");
  const [maxPrice, setMaxPrice] = useState(() => {
    const raw = Number(searchParams.get("maxPrice"));
    return !Number.isNaN(raw) && raw >= 15000 && raw <= 150000 ? raw : 150000;
  });
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");

  const buildParams = useCallback(() => {
    const sp = new URLSearchParams();
    if (city !== "All NCR") sp.set("city", city);
    if (category !== "all") sp.set("category", category);
    if (q.trim()) sp.set("q", q.trim());
    if (billOnly) sp.set("bill", "true");
    if (warrantyOnly) sp.set("warranty", "true");
    if (aadhaarOnly) sp.set("aadhaar", "true");
    if (freshOnly) sp.set("fresh", "true");
    if (maxPrice < 150000) sp.set("maxPrice", String(maxPrice));
    if (sort !== "newest") sp.set("sort", sort);
    return sp;
  }, [city, category, q, billOnly, warrantyOnly, aadhaarOnly, freshOnly, maxPrice, sort]);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setFetchError("");
    try {
      const sp = buildParams();
      const apiParams = new URLSearchParams(sp);
      apiParams.set("sort", sort);

      // Sync filters to URL without full reload so browser Back preserves them
      const qs = sp.toString();
      const nextUrl = qs ? `/?${qs}` : "/";
      window.history.replaceState(null, "", nextUrl);

      const res = await fetch(`/api/listings?${apiParams.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setFetchError(data.error || "Could not load listings right now.");
        return;
      }
      const data = await res.json();
      setListings(data.listings || []);
    } catch {
      setFetchError("Network error while loading listings. Please retry.");
    } finally {
      setLoading(false);
    }
  }, [buildParams, sort]);

  useEffect(() => {
    // Avoid redundant shimmer on initial unfiltered SSR render
    if (firstMountRef.current) {
      firstMountRef.current = false;
      const hasInitialUrlFilters = buildParams().toString().length > 0;
      if (!hasInitialUrlFilters) return;
    }
    const timer = setTimeout(fetchListings, 200);
    return () => clearTimeout(timer);
  }, [fetchListings, user?.id, buildParams]);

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
    setQ("");
    setCity("All NCR");
    setCategory("all");
    setBillOnly(false);
    setWarrantyOnly(false);
    setAadhaarOnly(false);
    setFreshOnly(false);
    setMaxPrice(150000);
    setSort("newest");
  };

  const hasFilters =
    q.trim().length > 0 ||
    city !== "All NCR" ||
    category !== "all" ||
    billOnly ||
    warrantyOnly ||
    aadhaarOnly ||
    freshOnly ||
    maxPrice < 150000;

  const activeFilterCount = [
    billOnly,
    warrantyOnly,
    aadhaarOnly,
    freshOnly,
    maxPrice < 150000,
    city !== "All NCR",
  ].filter(Boolean).length;

  const filterControls = (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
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
            onChange={(e) => setFreshOnly(e.target.checked)}
          />
          <Zap className="w-3.5 h-3.5 text-[#124B43]" strokeWidth={2.2} />
          Fresh (&lt; 24h)
        </label>
        <label
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-medium transition ${
            aadhaarOnly
              ? "brand-pill border-[#124B43] font-semibold"
              : "border-[#CFD6CC] bg-white text-[#172522] hover:border-[#124B43]"
          }`}
        >
          <input
            type="checkbox"
            checked={aadhaarOnly}
            onChange={(e) => setAadhaarOnly(e.target.checked)}
          />
          ID Verified Sellers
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
            onChange={(e) => setBillOnly(e.target.checked)}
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
            onChange={(e) => setWarrantyOnly(e.target.checked)}
          />
          Under Warranty
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-[13px]">
        <label className="flex items-center gap-2 text-[#4B5C57]">
          <span>Max:</span>
          <input
            type="range"
            min={15000}
            max={150000}
            step={5000}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="w-28"
            aria-label="Maximum price"
          />
          <span className="font-bold text-[#172522] tabular-nums min-w-[74px]">
            {maxPrice >= 150000 ? "Any" : formatINR(maxPrice)}
          </span>
        </label>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort listings"
          className="px-3 py-1.5 rounded-[10px] border border-[#CFD6CC] bg-white text-[#172522] font-medium focus:outline-none focus:border-[#124B43]"
        >
          <option value="newest">Newest first</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
        </select>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1240px] mx-auto px-4 py-6 sm:py-8 space-y-8">
      {/* Compact Brand Hero */}
      <section className="card-surface px-5 py-6 sm:px-8 sm:py-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3 max-w-xl">
          <h1 className="font-heading text-[28px] sm:text-[34px] font-extrabold text-[#172522] tracking-tight leading-[1.12]">
            Great tech. A second life.
          </h1>
          <p className="text-[15px] sm:text-[16px] text-[#4B5C57] leading-relaxed">
            Discover pre-owned electronics from real people in Delhi NCR.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() =>
                feedRef.current?.scrollIntoView({ behavior: "smooth" })
              }
              className="brand-btn px-5 py-2.5 rounded-[10px] text-[14px]"
            >
              Explore Gadgets
            </button>
            <Link
              href="/sell"
              className="brand-outline px-5 py-2.5 rounded-[10px] text-[14px]"
            >
              Sell Your Gadget
            </Link>
          </div>
        </div>

        <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-[13px] text-[#172522] lg:max-w-sm shrink-0">
          {[
            "Verified sellers",
            "No dealers",
            "No promoted listings",
            "Transparent product info",
          ].map((item) => (
            <li key={item} className="flex items-center gap-2 font-medium">
              <ShieldCheck className="w-4 h-4 text-[#124B43] shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Search + Location + Category Strip */}
      <section className="space-y-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchListings();
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 card-surface p-2"
        >
          <div className="flex-1 flex items-center min-w-0 px-2">
            <Search className="w-[18px] h-[18px] text-[#667570] shrink-0" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search phones, laptops, cameras, consoles or sector..."
              aria-label="Search pre-owned electronics"
              className="flex-1 bg-transparent px-3 py-2 text-[14px] text-[#172522] placeholder-[#667570] focus:outline-none min-w-0"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label="Clear search"
                className="p-1.5 rounded-full text-[#667570] hover:bg-[#EFF2EB]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 border-t sm:border-t-0 sm:border-l border-[#E3E7DF] pt-2 sm:pt-0 sm:pl-3">
            <div className="flex-1 sm:flex-none flex items-center gap-1.5 text-[13px] font-medium text-[#172522] px-2">
              <MapPin className="w-4 h-4 text-[#124B43] shrink-0" />
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                aria-label="Select Delhi NCR city"
                className="w-full sm:w-auto bg-transparent py-1.5 focus:outline-none font-semibold"
              >
                <option value="All NCR">All Delhi NCR</option>
                {NCR_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="brand-btn px-5 py-2.5 rounded-[10px] text-[14px] shrink-0"
            >
              Search
            </button>
          </div>
        </form>

        {/* Category Icon Row */}
        <div
          className="flex items-center gap-2.5 overflow-x-auto scrollbar-none pb-1"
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
                onClick={() => setCategory(tile.id)}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-full border text-[13px] whitespace-nowrap transition shrink-0 ${
                  active
                    ? "bg-[#124B43] text-white border-[#124B43] font-semibold"
                    : "bg-white text-[#172522] border-[#E3E7DF] hover:border-[#124B43] font-medium"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.9} />
                <span>{tile.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Listing Feed (Single clean grid — zero duplicates) */}
      <section ref={feedRef} id="marketplace-feed" className="space-y-4 scroll-mt-20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-[22px] font-bold text-[#172522] tracking-tight">
              {city === "All NCR" ? "Available across Delhi NCR" : `Available in ${city}`}
            </h2>
            <p className="text-[13px] text-[#53615D] tabular-nums mt-0.5">
              {loading
                ? "Updating results..."
                : `${listings.length} ${listings.length === 1 ? "listing" : "listings"}`}
              {city !== "All NCR" ? ` in ${city}` : ""}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[13px] font-semibold text-[#124B43] hover:underline px-2 py-1"
              >
                Reset all filters
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="md:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border border-[#CFD6CC] bg-white text-[13px] font-semibold text-[#172522]"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#124B43] text-white text-[11px]">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Desktop filters */}
        <div className="hidden md:block pb-3 border-b border-[#E3E7DF]">
          {filterControls}
        </div>

        {/* Mobile collapsible filters */}
        {mobileFiltersOpen && (
          <div className="md:hidden card-surface p-4 space-y-3">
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

        {/* Loading skeletons / Grid / Empty state */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <ListingSkeleton key={i} />
            ))}
          </div>
        ) : listings.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {listings.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                onToggleSave={handleToggleSave}
              />
            ))}
          </div>
        ) : (
          <div className="card-surface py-16 px-4 text-center space-y-3">
            <div className="font-heading text-[18px] font-bold text-[#172522]">
              {hasFilters
                ? "No gadgets match your current filters"
                : "Be the first to list in Delhi NCR"}
            </div>
            <p className="text-[14px] text-[#53615D] max-w-md mx-auto">
              {hasFilters
                ? "Try broadening your search term, increasing the max price, or resetting filters."
                : "Nivaar is ready for genuine pre-owned electronics from individual owners."}
            </p>
            <div className="flex flex-wrap justify-center gap-2.5 pt-1">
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
                className="brand-btn px-5 py-2.5 rounded-[10px] text-[14px]"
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
