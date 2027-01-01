"use client";

import Link from "next/link";
import {
  BadgeCheck,
  Camera,
  FileText,
  Heart,
  MailCheck,
  MapPin,
  Zap,
} from "lucide-react";
import {
  formatExactTimestamp,
  formatINR,
  getListingFreshness,
} from "@/lib/constants";
import type { ListingDTO } from "@/lib/types";

const IS_DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

interface ListingCardProps {
  listing: ListingDTO;
  onToggleSave?: (id: string) => void;
}

export function ListingCard({ listing, onToggleSave }: ListingCardProps) {
  const coverPhoto = listing.photos[0] || null;
  const isSamplePhoto = IS_DEMO && Boolean(coverPhoto?.startsWith("/seed/"));
  const fresh = getListingFreshness(listing.createdAt, listing.bumpedAt);
  const isFlash = fresh.tier === "flash" && listing.status === "ACTIVE";
  const isToday = fresh.tier === "today" && listing.status === "ACTIVE";

  const keySpec = [
    listing.storage,
    listing.batteryHealth ? `${listing.batteryHealth}% Battery` : listing.ram,
  ]
    .filter(Boolean)
    .join(" · ");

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
                {listing.brand} {listing.model}
              </span>
              <span className="text-xs text-[#667570] mt-0.5">{listing.storage}</span>
            </div>
          )}

          {/* Status or Freshness Pill (clearly distinct from product condition) */}
          {listing.status !== "ACTIVE" ? (
            <span
              className={`absolute top-2 left-2 px-2 py-0.5 rounded-md text-xs font-bold text-white shadow-xs uppercase tracking-wide ${
                listing.status === "RESERVED" ? "bg-amber-600" : "bg-rose-600"
              }`}
            >
              {listing.status}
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

        {/* 3. Asking Price & 4. Condition */}
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 pt-0.5">
          <span className="price-text text-[17px] sm:text-[19px] font-extrabold text-[#172522] tabular-nums tracking-tight">
            {formatINR(listing.priceInr)}
          </span>
          <span className="text-[11px] sm:text-[12px] font-medium px-2 py-0.5 rounded-full bg-[#EFF2EB] text-[#4B5C57] whitespace-nowrap">
            {listing.conditionGrade}
          </span>
        </div>

        {/* 5. Key Category-Specific Specs */}
        <p className="text-[13px] text-[#4B5C57] truncate">
          {keySpec || `${listing.brand} · ${listing.purchaseYear}`}
        </p>

        {/* 6. Essential Verification Badges (clearly separating Email vs Government ID) */}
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
          {listing.seller.aadhaarVerified && (
            <span
              className="inline-flex items-center gap-1 text-[12px] font-medium px-2 py-0.5 rounded-full bg-[#E9F1EE] border border-[#124B43]/25 text-[#124B43]"
              title="Optional government ID verification completed — documents are never shown publicly"
            >
              <BadgeCheck className="w-3.5 h-3.5 shrink-0" />
              ID Verified
            </span>
          )}
          {listing.billAvailable && (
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
            title={listing.isSaved ? "Saved" : "Save gadget"}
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
