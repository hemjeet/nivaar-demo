"use client";

import Link from "next/link";
import { BadgeCheck, Camera, Heart, ShieldCheck, Zap } from "lucide-react";
import {
  formatExactTimestamp,
  formatINR,
  getListingFreshness,
} from "@/lib/constants";
import type { ListingDTO } from "@/lib/types";

interface ListingCardProps {
  listing: ListingDTO;
  onToggleSave?: (id: string) => void;
}

export function ListingCard({ listing, onToggleSave }: ListingCardProps) {
  const coverPhoto = listing.photos[0] || null;
  const fresh = getListingFreshness(listing.createdAt, listing.bumpedAt);
  const isFlash = fresh.tier === "flash" && listing.status === "ACTIVE";
  const isToday = fresh.tier === "today" && listing.status === "ACTIVE";
  const keySpec = [
    listing.storage,
    listing.batteryHealth ? `${listing.batteryHealth}% Bat` : listing.ram,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="c-card flex flex-col">
      {/* Seller mini-header ABOVE photo */}
      <div className="flex items-center gap-2 mb-2 min-w-0">
        <div className="w-7 h-7 rounded-full bg-[#2C2C2D] text-white text-xs font-bold flex items-center justify-center shrink-0">
          {listing.seller.avatarInitials}
        </div>
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-1">
            <span className="text-xs font-semibold text-[#2C2C2D] truncate">
              {listing.seller.username}
            </span>
            {listing.seller.aadhaarVerified ? (
              <BadgeCheck
                className="w-3.5 h-3.5 text-[#008F6F] shrink-0"
                aria-label="Aadhaar Verified End-User"
              />
            ) : null}
          </div>
          <div
            className="text-xs text-[#73767C] truncate"
            title={`Posted ${formatExactTimestamp(listing.createdAt)}${
              fresh.wasBumped
                ? ` · Bumped ${formatExactTimestamp(listing.bumpedAt)}`
                : ""
            }`}
          >
            {listing.seller.aadhaarVerified ? "Verified · " : ""}
            {fresh.tier === "standard" && fresh.wasBumped
              ? `Bumped ${fresh.bumpedLabel}`
              : `Posted ${fresh.ageLabel}`}
          </div>
        </div>
      </div>

      {/* Borderless 1:1 photo slot */}
      <Link href={`/listings/${listing.id}`} className="block">
        <div
          className={`c-photo-box bg-[#F3F4F6] flex flex-col items-center justify-center text-center select-none ${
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
            <div className="p-4 flex flex-col items-center justify-center text-[#57585A]">
              <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center mb-1.5 shadow-sm">
                <Camera className="w-5 h-5" strokeWidth={1.8} />
              </div>
              <span className="text-xs font-semibold text-[#2C2C2D]">
                {listing.brand} {listing.model}
              </span>
              <span className="text-xs text-[#73767C] mt-0.5">
                {listing.storage}
              </span>
            </div>
          )}

          {listing.status !== "ACTIVE" ? (
            <span
              className={`absolute top-2 right-2 px-2 py-0.5 rounded text-xs font-bold text-white shadow-sm ${
                listing.status === "RESERVED" ? "bg-amber-500" : "bg-rose-600"
              }`}
            >
              {listing.status}
            </span>
          ) : isFlash ? (
            <span
              className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#b3e464] text-[#124943] text-[11px] font-extrabold shadow-sm flex items-center gap-1"
              title={`Posted ${formatExactTimestamp(listing.createdAt)}`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#124943] fresh-pulse-dot" />
              <Zap className="w-3 h-3 fill-[#124943]" strokeWidth={2.2} />
              {fresh.ageLabel}
            </span>
          ) : isToday ? (
            <span
              className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#124943]/95 text-white text-[11px] font-semibold shadow-sm backdrop-blur-xs"
              title={`Posted ${formatExactTimestamp(listing.createdAt)}`}
            >
              New · {fresh.ageLabel}
            </span>
          ) : null}

          {listing.warrantyActive && listing.status === "ACTIVE" && (
            <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#141414]/80 text-white text-xs font-medium backdrop-blur-xs">
              Warranty
            </span>
          )}

          {listing.billAvailable && (
            <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-white/95 text-xs font-semibold text-[#00664F] flex items-center gap-1 shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5" />
              Bill Verified
            </span>
          )}
        </div>
      </Link>

      <div className="pt-2.5 space-y-0.5 flex-1 flex flex-col">
        <Link href={`/listings/${listing.id}`}>
          <h3 className="c-title text-[14px] text-[#2C2C2D] line-clamp-1 font-normal transition">
            {listing.title}
          </h3>
        </Link>
        <div className="flex items-baseline gap-2">
          <span className="text-[16px] font-bold text-[#141414] tabular-nums">
            {formatINR(listing.priceInr)}
          </span>
          <span className="text-xs font-medium text-[#73767C]">
            {listing.conditionGrade}
          </span>
        </div>
        <div className="text-xs text-[#57585A] truncate">{keySpec}</div>
        <div className="mt-auto pt-1.5 flex items-center justify-between gap-2">
          <span className="text-xs text-[#73767C] truncate">
            {listing.city} · {listing.meetupZone}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onToggleSave?.(listing.id);
            }}
            className="flex items-center gap-1 text-xs text-[#57585A] hover:text-rose-500 shrink-0 transition"
            aria-label={listing.isSaved ? "Unsave gadget" : "Save gadget"}
          >
            <Heart
              className={`w-4 h-4 ${
                listing.isSaved ? "text-rose-500 fill-rose-500" : ""
              }`}
              strokeWidth={1.9}
            />
            <span className="tabular-nums">{listing.likesCount}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
