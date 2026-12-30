"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Camera,
  Cpu,
  Gamepad2,
  Headphones,
  Laptop,
  LayoutGrid,
  MapPin,
  Search,
  ShieldCheck,
  Smartphone,
  Zap,
} from "lucide-react";
import { CATEGORIES, NCR_CITIES, formatINR } from "@/lib/constants";
import type { ListingDTO } from "@/lib/types";
import { ListingCard } from "./ListingCard";
import { useApp } from "./AppProvider";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  all: LayoutGrid,
  phones: Smartphone,
  laptops: Laptop,
  pc: Cpu,
  audio: Headphones,
  cameras: Camera,
  gaming: Gamepad2,
  bill: ShieldCheck,
};

const EXPLORE_TILES = [
  { id: "all", label: "All Gadgets", bg: "#F0F1F1" },
  ...CATEGORIES.map((c) => ({ id: c.id, label: c.shortLabel, bg: c.bg })),
  { id: "bill", label: "With Bill", bg: "#DCFCE7" },
];

export function MarketplaceFeed({
  initialListings,
}: {
  initialListings: ListingDTO[];
}) {
  const searchParams = useSearchParams();
  const { user, openAuthModal, openChatDrawer, showToast } = useApp();

  const [listings, setListings] = useState<ListingDTO[]>(initialListings);
  const [loading, setLoading] = useState(false);

  const [q, setQ] = useState("");
  const [city, setCity] = useState("All NCR");
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const [billOnly, setBillOnly] = useState(false);
  const [warrantyOnly, setWarrantyOnly] = useState(false);
  const [aadhaarOnly, setAadhaarOnly] = useState(false);
  const [freshOnly, setFreshOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState(150000);
  const [sort, setSort] = useState("newest");

  useEffect(() => {
    const paramCat = searchParams.get("category");
    if (paramCat) setCategory(paramCat);
  }, [searchParams]);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (city !== "All NCR") sp.set("city", city);
      if (category !== "all" && category !== "bill") sp.set("category", category);
      if (q.trim()) sp.set("q", q.trim());
      if (billOnly || category === "bill") sp.set("bill", "true");
      if (warrantyOnly) sp.set("warranty", "true");
      if (aadhaarOnly) sp.set("aadhaar", "true");
      if (freshOnly) sp.set("fresh", "true");
      if (maxPrice < 150000) sp.set("maxPrice", String(maxPrice));
      sp.set("sort", sort);

      const res = await fetch(`/api/listings?${sp.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setListings(data.listings || []);
      }
    } finally {
      setLoading(false);
    }
  }, [city, category, q, billOnly, warrantyOnly, aadhaarOnly, freshOnly, maxPrice, sort]);

  useEffect(() => {
    const timer = setTimeout(fetchListings, 180);
    return () => clearTimeout(timer);
  }, [fetchListings, user?.id]);

  const handleToggleSave = async (id: string) => {
    if (!user) {
      openAuthModal();
      showToast("Sign in to save gadgets");
      return;
    }
    const res = await fetch(`/api/listings/${id}/save`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setListings((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, isSaved: data.saved, likesCount: data.likesCount }
            : item
        )
      );
      showToast(data.saved ? "Saved to dashboard" : "Removed from saved");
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

  const billVerifiedTop = listings
    .filter((l) => l.billAvailable && l.seller.aadhaarVerified && l.status === "ACTIVE")
    .slice(0, 4);

  return (
    <div>
      {/* Integrated Search + NCR Zone Bar */}
      <div className="border-b border-[#F0F1F1] bg-white sticky top-16 z-20">
        <div className="max-w-[1240px] mx-auto px-4 py-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchListings();
            }}
            className="flex-1 flex items-center bg-[#F0F1F1] rounded-md overflow-hidden focus-within:ring-2 focus-within:ring-[#008F6F]/25 transition"
          >
            <Search className="w-4 h-4 text-[#57585A] ml-3.5 shrink-0" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search iPhone 15, MacBook M2, PS5, RTX 4070, sector..."
              className="flex-1 bg-transparent px-3 py-2.5 text-[14px] text-[#2C2C2D] placeholder-[#73767C] focus:outline-none min-w-0"
            />
            <div className="h-5 w-px bg-[#D7D9DB] hidden sm:block" />
            <div className="hidden sm:flex items-center px-3 gap-1.5 text-xs font-semibold text-[#2C2C2D] shrink-0">
              <MapPin className="w-3.5 h-3.5 text-[#008F6F]" />
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="bg-transparent focus:outline-none cursor-pointer pr-1"
              >
                <option value="All NCR">All Delhi NCR</option>
                {NCR_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="brand-btn px-5 py-2.5 text-xs font-bold h-full shrink-0">
              Search
            </button>
          </form>

          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="sm:hidden bg-[#F0F1F1] rounded-md px-3 py-2 text-xs font-semibold text-[#2C2C2D]"
          >
            <option value="All NCR">All Delhi NCR</option>
            {NCR_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Zero-Ads / Anti-Dealer Pledge Strip */}
      <div className="bg-[#F8FAFC] border-b border-[#EEF0F2]">
        <div className="max-w-[1240px] mx-auto px-4 py-2 flex flex-wrap items-center justify-center sm:justify-between gap-x-5 gap-y-1 text-xs text-[#57585A]">
          <span className="font-semibold text-[#141414]">✓ Zero Ads</span>
          <span className="font-semibold text-[#00664F]">✓ Aadhaar-Verified End-Users Only</span>
          <span>✓ No Dealers / Brokers (Max 3 active posts)</span>
          <span>✓ Realistic Pricing &amp; Mandatory Category Specs</span>
        </div>
      </div>

      <div className="max-w-[1240px] mx-auto px-4 py-6 space-y-8">
        {/* Explore Category Strip */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="text-[20px] font-bold text-[#141414] tracking-tight">
              Explore Verified NCR Tech
            </h1>
            {hasFilters ? (
              <button
                onClick={resetFilters}
                className="text-xs font-semibold text-[#008F6F] hover:underline"
              >
                Reset filters
              </button>
            ) : (
              <Link
                href="/verify"
                className="text-xs font-semibold text-[#008F6F] hover:underline"
              >
                Get Aadhaar Verified →
              </Link>
            )}
          </div>
          <div className="flex items-start gap-4 sm:gap-6 overflow-x-auto scrollbar-none pb-1">
            {EXPLORE_TILES.map((tile) => {
              const Icon = ICON_MAP[tile.id] || LayoutGrid;
              const active = category === tile.id;
              return (
                <button
                  key={tile.id}
                  onClick={() => {
                    setCategory(tile.id);
                    if (tile.id !== "bill") setBillOnly(false);
                  }}
                  className="flex flex-col items-center gap-2 shrink-0 w-[76px] group"
                >
                  <div
                    className={`w-16 h-16 rounded-2xl flex items-center justify-center transition border-2 ${
                      active
                        ? "border-[#008F6F] shadow-sm"
                        : "border-transparent group-hover:scale-105"
                    }`}
                    style={{ background: tile.bg }}
                  >
                    <Icon className="w-7 h-7 text-[#2C2C2D]" strokeWidth={1.8} />
                  </div>
                  <span
                    className={`text-xs text-center leading-tight ${
                      active ? "font-bold text-[#008F6F]" : "font-medium text-[#2C2C2D]"
                    }`}
                  >
                    {tile.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Aadhaar & Bill-Verified Showcase */}
        {!hasFilters && billVerifiedTop.length >= 4 && (
          <section className="space-y-4 rounded-xl bg-[#F8FAFC] p-5 border border-[#EEF0F2]">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-[18px] font-bold text-[#141414]">
                    Aadhaar &amp; Bill-Verified Picks
                  </h2>
                  <span className="px-2 py-0.5 rounded text-xs font-bold brand-pill">
                    End-Users Only
                  </span>
                </div>
                <p className="text-xs text-[#57585A]">
                  Zero promoted slots — ranked purely by recency &amp; fair trust checks
                </p>
              </div>
              <button
                onClick={() => {
                  setBillOnly(true);
                  setAadhaarOnly(true);
                }}
                className="text-xs font-semibold text-[#008F6F] hover:underline shrink-0"
              >
                See all →
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
              {billVerifiedTop.map((l) => (
                <ListingCard
                  key={l.id}
                  listing={l}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>
          </section>
        )}

        {/* Main Listing Feed */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[20px] font-bold text-[#141414] tracking-tight">
              {city === "All NCR" ? "Fresh NCR Finds" : `Verified in ${city}`}
            </h2>
            <span className="text-xs text-[#73767C] tabular-nums">
              {loading ? "Updating..." : `${listings.length} approved listings`}
            </span>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-2 border-b border-[#F0F1F1]">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border cursor-pointer font-medium transition ${
                  freshOnly
                    ? "bg-[#b3e464] border-[#8ec43b] text-[#124943] font-bold"
                    : "border-[#E0E2E4] bg-white text-[#2C2C2D] hover:border-[#b3e464]"
                }`}
              >
                <input
                  type="checkbox"
                  checked={freshOnly}
                  onChange={(e) => setFreshOnly(e.target.checked)}
                />
                <Zap className="w-3.5 h-3.5 text-[#124943]" strokeWidth={2.3} />
                Fresh (&lt; 24h)
              </label>
              <label
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border cursor-pointer font-medium transition ${
                  aadhaarOnly
                    ? "brand-pill border-[#008F6F] font-semibold"
                    : "border-[#E0E2E4] bg-white text-[#2C2C2D]"
                }`}
              >
                <input
                  type="checkbox"
                  checked={aadhaarOnly}
                  onChange={(e) => setAadhaarOnly(e.target.checked)}
                />
                Aadhaar Verified Only
              </label>
              <label
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border cursor-pointer font-medium transition ${
                  billOnly
                    ? "brand-pill border-[#008F6F] font-semibold"
                    : "border-[#E0E2E4] bg-white text-[#2C2C2D]"
                }`}
              >
                <input
                  type="checkbox"
                  checked={billOnly}
                  onChange={(e) => setBillOnly(e.target.checked)}
                />
                Bill Available
              </label>
              <label
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border cursor-pointer font-medium transition ${
                  warrantyOnly
                    ? "brand-pill border-[#008F6F] font-semibold"
                    : "border-[#E0E2E4] bg-white text-[#2C2C2D]"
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

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-2 text-[#57585A]">
                <span>Max:</span>
                <input
                  type="range"
                  min={15000}
                  max={150000}
                  step={5000}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-24 sm:w-28"
                />
                <span className="font-bold text-[#141414] tabular-nums min-w-[68px]">
                  {formatINR(maxPrice)}
                </span>
              </label>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="px-3 py-1.5 rounded-md border border-[#E0E2E4] bg-white text-[#2C2C2D] font-medium focus:outline-none focus:border-[#008F6F]"
              >
                <option value="newest">Newest (Fair Order)</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {listings.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-5 gap-y-8">
              {listings.map((item) => (
                <ListingCard
                  key={item.id}
                  listing={item}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>
          ) : (
            <div className="py-16 text-center rounded-xl border border-dashed border-[#D7D9DB] space-y-2.5">
              <div className="text-base font-bold text-[#141414]">
                No gadgets match these filters
              </div>
              <button
                onClick={resetFilters}
                className="brand-btn px-5 py-2 rounded-md text-xs font-semibold"
              >
                Reset filters
              </button>
            </div>
          )}
        </section>

        {/* Minimal footer CTA */}
        <div className="rounded-xl bg-[#EAF8F4] border border-[#008F6F]/15 p-5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-[#00664F] font-medium">
            Have a personal gadget to sell in Delhi NCR? No listing fee, no ads, verified buyers only.
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => openChatDrawer()}
              className="brand-outline px-4 py-2 rounded-md font-bold"
            >
              Open Inbox
            </button>
            <Link href="/sell" className="brand-btn px-4 py-2 rounded-md font-bold">
              Post a Gadget
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
