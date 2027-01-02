"use client";

import Link from "next/link";
import { Camera, FileText, Heart, MailCheck, MapPin, Zap } from "lucide-react";
import {
  formatExactTimestamp,
  formatPriceWithTransaction,
  getListingFreshness,
} from "@/lib/constants";
import type { ListingDTO } from "@/lib/types";

const IS_DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

const TX_BADGE: Record<string, { label: string; cls: string }> = {
  SALE: { label: "For Sale", cls: "bg-[#124B43] text-white" },
  RENT: { label: "For Rent", cls: "bg-[#1D4ED8] text-white" },
  LEASE: { label: "For Lease", cls: "bg-[#6D28D9] text-white" },
  PG: { label: "PG / Shared", cls: "bg-[#0F766E] text-white" },
};

interface ListingCardProps {
  listing: ListingDTO;
  onToggleSave?: (id: string) => void;
}

function formatKm(raw?: string): string {
  if (!raw) return "";
  const n = Number(String(raw).replace(/,/g, ""));
  if (Number.isNaN(n)) return raw;
  return `${n.toLocaleString("en-IN")} km`;
}

function formatArea(raw?: string): string {
  if (!raw) return "";
  const n = Number(String(raw).replace(/,/g, ""));
  if (Number.isNaN(n)) return `${raw} sq.ft`;
  return `${n.toLocaleString("en-IN")} sq.ft`;
}

export function ListingCard({ listing, onToggleSave }: ListingCardProps) {
  const verticalId = listing.verticalId || "electronics";
  const tx = (listing.transactionType || "SALE").toUpperCase();
  const specs = listing.categorySpecs || {};

  const coverPhoto = listing.photos[0] || null;
  const isSamplePhoto = IS_DEMO && Boolean(coverPhoto?.startsWith("/seed/"));
  const fresh = getListingFreshness(listing.createdAt, listing.bumpedAt);
  const isFlash = fresh.tier === "flash" && listing.status === "ACTIVE";
  const isToday = fresh.tier === "today" && listing.status === "ACTIVE";

  const showConditionGrade = verticalId !== "properties";
  const showInvoiceBadge =
    listing.billAvailable && (verticalId === "electronics" || verticalId === "furniture-home");
  const showTxPill = verticalId === "properties" || tx !== "SALE";

  const keySpec = (() => {
    if (verticalId === "vehicles") {
      return [
        specs.kmDriven ? formatKm(specs.kmDriven) : "",
        specs.fuelType || specs.bikeType || specs.partType || "",
        specs.transmission || specs.wheelSize || specs.compatibility || "",
        specs.ownershipCount || "",
      ]
        .filter(Boolean)
        .slice(0, 3)
        .join(" · ");
    }
    if (verticalId === "properties") {
      return [
        specs.bhk || specs.roomSharing || specs.zoningType || "",
        specs.carpetAreaSqFt
          ? formatArea(specs.carpetAreaSqFt)
          : specs.plotAreaSqFt
            ? formatArea(specs.plotAreaSqFt)
            : "",
        specs.furnishing || specs.possessionStatus || "",
      ]
        .filter(Boolean)
        .slice(0, 3)
        .join(" · ");
    }
    if (verticalId === "furniture-home") {
      return [
        specs.material || "",
        specs.sizeOrSeating || listing.storage || "",
        specs.ageRange || "",
      ]
        .filter(Boolean)
        .slice(0, 3)
        .join(" · ");
    }
    return [
      listing.storage,
      listing.batteryHealth ? `${listing.batteryHealth}% Battery` : listing.ram,
    ]
      .filter(Boolean)
      .join(" · ");
  })();

  const formattedPrice =
    verticalId === "electronics"
      ? formatPriceWithTransaction(listing.priceInr, "SALE")
      : formatPriceWithTransaction(listing.priceInr, tx);

  return (
    <article className="c-card card-surface overflow-hidden flex flex-col h-full transition hover:border-[#CFD6CC]">
      {/* 1. Product Image */}
      <Link
        href={`/listings/${listing.id}`}
        prefetch={true}
        className="block p-2 pb-0"
        aria-label={`View ${listing.title}`}
      >
        <div
          className={`c-photo-box bg-[#EFF2EB] flex flex-col items-center justify-center text-center select-none ${
            isFlash ? "fresh-ring" : ""
          }`}
        >
          {coverPhoto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverPhoto}
              alt={listing.title}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="p-4 flex flex-col items-center justify-center text-[#53615D]">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center mb-1.5 shadow-xs">
                <Camera className="w-5 h-5" strokeWidth={1.8} />
              </div>
              <span className="text-[13px] font-semibold text-[#172522] line-clamp-1">
                {listing.brand || listing.model || listing.title}
              </span>
              {(keySpec || listing.storage) && (
                <span className="text-xs text-[#667570] mt-0.5 line-clamp-1">
                  {keySpec || listing.storage}
                </span>
              )}
            </div>
          )}

          {/* Status, Transaction or Freshness Pill */}
          {listing.status !== "ACTIVE" ? (
            <span
              className={`absolute top-2 left-2 px-2 py-0.5 rounded-md text-xs font-bold text-white shadow-xs uppercase tracking-wide ${
                listing.status === "RESERVED" ? "bg-amber-600" : "bg-rose-600"
              }`}
            >
              {listing.status}
            </span>
          ) : showTxPill && TX_BADGE[tx] ? (
            <span
              className={`absolute top-2 left-2 px-2 py-0.5 rounded-md text-[11px] font-bold shadow-xs ${TX_BADGE[tx].cls}`}
            >
              {TX_BADGE[tx].label}
            </span>
          ) : isFlash ? (
            <span
              className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#B9EA66] text-[#172522] text-xs font-bold shadow-xs flex items-center gap-1"
              title={`Listed ${formatExactTimestamp(listing.createdAt)}`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#124B43] fresh-pulse-dot" />
              <Zap className="w-3 h-3 fill-[#124B43] text-[#124B43]" strokeWidth={2.2} />
              Listed {fresh.ageLabel}
            </span>
          ) : isToday ? (
            <span
              className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#124B43] text-white text-xs font-semibold shadow-xs"
              title={`Listed ${formatExactTimestamp(listing.createdAt)}`}
            >
              Listed {fresh.ageLabel}
            </span>
          ) : null}

          {isSamplePhoto && (
            <span
              className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-[#172522]/70 text-white text-[10px] font-medium backdrop-blur-xs"
              title="Illustrative sample photo used in demo sandbox"
            >
              Sample photo
            </span>
          )}
        </div>
      </Link>

      {/* Card Body — Strict P1 Hierarchy */}
      <div className="p-3 pt-2.5 flex-1 flex flex-col gap-1">
        {/* 2. Product Title */}
        <Link href={`/listings/${listing.id}`} prefetch={true}>
          <h3 className="c-title font-heading text-[15px] font-semibold text-[#172522] leading-snug line-clamp-2 min-h-[2.6em] transition">
            {listing.title}
          </h3>
        </Link>

        {/* 3. Asking Price & 4. Condition (hidden for properties) */}
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 pt-0.5">
          <span className="price-text text-[17px] sm:text-[19px] font-extrabold text-[#172522] tabular-nums tracking-tight">
            {formattedPrice}
          </span>
          {showConditionGrade && listing.conditionGrade && (
            <span className="text-[11px] sm:text-[12px] font-medium px-2 py-0.5 rounded-full bg-[#EFF2EB] text-[#4B5C57] whitespace-nowrap">
              {listing.conditionGrade}
            </span>
          )}
        </div>

        {/* 5. Key Category-Specific Specs */}
        <p className="text-[13px] text-[#4B5C57] truncate">
          {keySpec ||
            [listing.brand, listing.purchaseYear].filter(Boolean).join(" · ") ||
            listing.category}
        </p>

        {/* 6. Essential Verification Badges (Email Verified only for MVP) */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {listing.seller.emailVerified && (
            <span
              className="inline-flex items-center gap-1 text-[12px] font-medium px-2 py-0.5 rounded-full brand-pill"
              title="Seller confirmed inbox ownership via email OTP — does not represent government ID verification"
            >
              <MailCheck className="w-3.5 h-3.5 shrink-0" />
              Email Verified
            </span>
          )}
          {showInvoiceBadge && (
            <span
              className="inline-flex items-center gap-1 text-[12px] font-medium px-2 py-0.5 rounded-full bg-[#F7F8F4] border border-[#E3E7DF] text-[#4B5C57]"
              title="Seller declared original purchase invoice is available"
            >
              <FileText className="w-3 h-3 shrink-0" />
              Invoice Declared
            </span>
          )}
        </div>

        {/* 7. Approximate Location & 8. Save Button */}
        <div className="mt-auto pt-2 border-t border-[#EFF2EB] flex items-center justify-between gap-2">
          <div className="min-w-0 text-[13px] text-[#53615D]">
            <div className="flex items-center gap-1 truncate">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-[#667570]" />
              <span className="truncate">
                {listing.city} · {listing.locality}
              </span>
            </div>
            <div
              className="text-[12px] text-[#667570] pl-[18px]"
              title={`Posted ${formatExactTimestamp(listing.createdAt)}`}
            >
              {fresh.tier === "standard" && fresh.wasBumped
                ? `Updated ${fresh.bumpedLabel}`
                : `Posted ${fresh.ageLabel}`}
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onToggleSave?.(listing.id);
            }}
            className={`w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 border transition ${
              listing.isSaved
                ? "border-rose-200 bg-rose-50 text-rose-600"
                : "border-[#E3E7DF] bg-white text-[#53615D] hover:text-rose-600 hover:border-rose-200"
            }`}
            aria-label={
              listing.isSaved
                ? `Remove ${listing.title} from saved`
                : `Save ${listing.title}`
            }
            title={listing.isSaved ? "Saved" : "Save listing"}
          >
            <Heart
              className={`w-4 h-4 ${listing.isSaved ? "fill-rose-500 text-rose-500" : ""}`}
              strokeWidth={1.9}
            />
          </button>
        </div>
      </div>
    </article>
  );
}
