"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BadgeCheck,
  Camera,
  CheckCircle2,
  FileText,
  Flag,
  Heart,
  MapPin,
  ShieldCheck,
  Star,
  X,
  Zap,
} from "lucide-react";
import {
  CATEGORY_LABEL_MAP,
  formatExactTimestamp,
  formatINR,
  getListingFreshness,
} from "@/lib/constants";
import { getSpecLabel } from "@/lib/categorySpecs";
import type { ListingDTO } from "@/lib/types";
import { useApp } from "./AppProvider";

export function ListingDetailClient({
  initialListing,
}: {
  initialListing: ListingDTO;
}) {
  const { user, openAuthModal, openChatDrawer, showToast } = useApp();
  const [listing, setListing] = useState<ListingDTO>(initialListing);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [billModalOpen, setBillModalOpen] = useState(false);

  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [offerAmount, setOfferAmount] = useState(
    String(Math.round((initialListing.priceInr * 0.94) / 500) * 500)
  );
  const [offerNote, setOfferNote] = useState(
    `Can inspect at ${initialListing.meetupZone}`
  );
  const [sendingOffer, setSendingOffer] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("DEALER");
  const [reportDetails, setReportDetails] = useState("");
  const [reporting, setReporting] = useState(false);

  const isOwner = user?.id === listing.sellerId;
  const fresh = getListingFreshness(listing.createdAt, listing.bumpedAt);
  const pct =
    listing.fairHighInr > listing.fairLowInr
      ? Math.min(
          96,
          Math.max(
            4,
            ((listing.priceInr - listing.fairLowInr) /
              (listing.fairHighInr - listing.fairLowInr)) *
              100
          )
        )
      : 50;

  const dealTag =
    listing.priceInr <= listing.fairLowInr
      ? { label: "Great deal", cls: "bg-[#EAF8F4] text-[#00664F]" }
      : listing.priceInr <= listing.fairHighInr
        ? { label: "Fair price", cls: "bg-[#F5F6F8] text-[#2C2C2D]" }
        : { label: "Above market avg", cls: "bg-amber-50 text-amber-800" };

  const handleToggleSave = async () => {
    if (!user) {
      openAuthModal();
      showToast("Sign in to save gadgets");
      return;
    }
    const res = await fetch(`/api/listings/${listing.id}/save`, {
      method: "POST",
    });
    if (res.ok) {
      const data = await res.json();
      setListing((prev) => ({
        ...prev,
        isSaved: data.saved,
        likesCount: data.likesCount,
      }));
      showToast(data.saved ? "Saved to dashboard" : "Removed from saved");
    }
  };

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal();
      return;
    }
    const amt = Number(offerAmount);
    if (!amt || amt < 100) return;
    setSendingOffer(true);
    try {
      const threadRes = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId: listing.id }),
      });
      const threadData = await threadRes.json();
      if (!threadRes.ok) {
        showToast(threadData.error || "Could not start offer");
        return;
      }
      const msgRes = await fetch(`/api/chats/${threadData.threadId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: offerNote.trim() || `Structured offer: ${formatINR(amt)}`,
          kind: "OFFER",
          offerAmountInr: amt,
        }),
      });
      if (msgRes.ok) {
        setOfferModalOpen(false);
        showToast(`Offer of ${formatINR(amt)} sent!`);
        openChatDrawer(threadData.threadId);
      }
    } finally {
      setSendingOffer(false);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal();
      return;
    }
    setReporting(true);
    try {
      const res = await fetch(`/api/listings/${listing.id}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reportReason, details: reportDetails }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Report failed");
        return;
      }
      setReportOpen(false);
      setReportDetails("");
      showToast("Report submitted to moderation queue. Thank you!");
    } finally {
      setReporting(false);
    }
  };

  const activePhoto = listing.photos[photoIdx] || null;
  const specEntries = Object.entries(listing.categorySpecs || {});

  return (
    <div className="max-w-[1240px] mx-auto px-4 py-6 space-y-6">
      <nav className="text-xs text-[#73767C] flex items-center gap-1.5 flex-wrap">
        <Link href="/" className="hover:text-[#141414] font-medium">
          Home
        </Link>
        <span>/</span>
        <Link href={`/?category=${listing.category}`} className="hover:text-[#141414]">
          {CATEGORY_LABEL_MAP[listing.category] || listing.category}
        </Link>
        <span>/</span>
        <span className="text-[#2C2C2D] truncate">{listing.title}</span>
      </nav>

      {listing.approvalStatus !== "APPROVED" && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          <strong>Moderation Status: {listing.approvalStatus}</strong>
          {listing.moderationNote ? ` — ${listing.moderationNote}` : ""}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-7">
          {/* Gallery */}
          <div className="space-y-3">
            <div className="relative rounded-xl overflow-hidden bg-[#F3F4F6] aspect-[4/3] max-h-[460px] w-full flex items-center justify-center">
              {activePhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activePhoto}
                  alt={listing.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="p-8 text-center flex flex-col items-center text-[#57585A]">
                  <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-sm mb-2">
                    <Camera className="w-6 h-6" />
                  </div>
                  <div className="font-bold text-[#141414]">
                    {listing.brand} {listing.model}
                  </div>
                  <div className="text-xs mt-0.5">
                    No photos uploaded yet — ask for live pictures in chat
                  </div>
                </div>
              )}

              {listing.photos.length > 0 && (
                <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded bg-[#141414]/80 text-white text-xs font-semibold">
                  {photoIdx + 1} / {listing.photos.length}
                </span>
              )}
              {listing.billAvailable && (
                <button
                  onClick={() => setBillModalOpen(true)}
                  className="absolute bottom-3 left-3 px-3 py-1.5 rounded bg-white/95 text-xs font-bold text-[#00664F] shadow-sm flex items-center gap-1.5 hover:bg-white"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Preview Invoice Info
                </button>
              )}
            </div>

            {listing.photos.length > 1 && (
              <div className="flex gap-2 overflow-x-auto scrollbar-none">
                {listing.photos.map((url, idx) => (
                  <button
                    key={url + idx}
                    onClick={() => setPhotoIdx(idx)}
                    className={`w-20 h-16 rounded-lg overflow-hidden border-2 shrink-0 ${
                      idx === photoIdx ? "border-[#008F6F]" : "border-transparent"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`Photo ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Core Specs + Category Mandatory Fields */}
          <section className="space-y-4 border-b border-[#F0F1F1] pb-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-2xl font-bold text-[#141414]">{listing.title}</h1>
              <span className="text-xs font-bold px-2.5 py-1 rounded brand-pill">
                100% Mandatory Specs Verified
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              {[
                ["Brand", listing.brand],
                ["Model", listing.model],
                ["Storage / Spec", listing.storage],
                ["Memory / Detail", listing.ram || "—"],
                ["Purchase Year", String(listing.purchaseYear)],
                [
                  "Battery Health",
                  listing.batteryHealth ? `${listing.batteryHealth}%` : "N/A",
                ],
                ["Original Bill", listing.billAvailable ? "✓ Available" : "No bill"],
                ["Original Box", listing.boxAvailable ? "Included" : "No box"],
                ["Warranty", listing.warrantyNote],
                [
                  "IMEI / Serial",
                  listing.imeiChecked
                    ? `Checked (${listing.imeiMasked || "Masked"})`
                    : "Pending",
                ],
                ["Condition", listing.conditionGrade],
                ["Seller Type", "Individual End-User"],
                ...specEntries.map(([k, v]) => [getSpecLabel(listing.category, k), v]),
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-lg bg-[#F8FAFC] border border-[#EEF0F2] p-3"
                >
                  <div className="text-[#73767C]">{k}</div>
                  <div className="font-bold text-[#141414] mt-0.5">{v}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Condition Report */}
          <section className="space-y-3 border-b border-[#F0F1F1] pb-7">
            <h2 className="text-base font-bold text-[#141414]">
              Condition Report &amp; Repair Disclosure
            </h2>
            <div className="divide-y divide-[#F0F1F1] text-xs">
              {[
                { label: "Screen / Display", val: listing.screenCondition, warn: false },
                { label: "Body / Chassis", val: listing.bodyCondition, warn: false },
                {
                  label: "Ports & Buttons",
                  val: listing.portsOk ? "Tested working OK" : "Issue disclosed",
                  warn: !listing.portsOk,
                },
                {
                  label: "Previous Repairs",
                  val: listing.previousRepairs
                    ? listing.defectsNote
                    : "None — original parts",
                  warn: listing.previousRepairs,
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <span className="font-semibold text-[#2C2C2D] flex items-center gap-2">
                    {row.warn ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-[#008F6F]" />
                    )}
                    {row.label}
                  </span>
                  <span
                    className={`text-right ${
                      row.warn ? "text-amber-800 font-semibold" : "text-[#57585A]"
                    }`}
                  >
                    {row.val}
                  </span>
                </div>
              ))}
            </div>
            <div className="pt-2 space-y-1">
              <div className="text-xs font-bold text-[#2C2C2D]">Seller Description</div>
              <p className="text-sm text-[#57585A] leading-relaxed">
                {listing.description}
              </p>
            </div>
          </section>

          {/* Safe Public Meetup Zone */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#141414]">
                Safe Public Meetup Zone
              </h2>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full brand-pill">
                Recommended Exchange Point
              </span>
            </div>
            <div className="rounded-xl overflow-hidden border border-[#E5E7EB]">
              <div
                className="relative h-44 flex items-center justify-center"
                style={{
                  backgroundColor: "#F1F5F9",
                  backgroundImage:
                    "linear-gradient(to right, rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.18) 1px, transparent 1px)",
                  backgroundSize: "28px 28px",
                }}
              >
                <div className="relative flex flex-col items-center">
                  <div className="relative flex items-center justify-center">
                    <span className="absolute w-10 h-10 rounded-full bg-[#008F6F]/30 pulse-pin" />
                    <div className="w-9 h-9 rounded-full bg-[#008F6F] text-white flex items-center justify-center shadow-lg border-2 border-white">
                      <MapPin className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-2 px-3 py-1 rounded-full bg-white shadow border border-[#E5E7EB] text-xs font-bold text-[#141414]">
                    {listing.meetupZone}
                  </div>
                </div>
              </div>
              <div className="px-4 py-3 bg-white flex flex-wrap items-center justify-between gap-2 text-xs text-[#57585A]">
                <span>
                  <strong className="text-[#141414]">
                    {listing.locality}, {listing.city}
                  </strong>{" "}
                  · Delhi NCR
                </span>
                <span>CCTV-covered daylight exchange recommended</span>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Sticky Action + Trust Profile + Report Button */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
          <div className="rounded-xl border border-[#E5E7EB] p-5 space-y-4 bg-white shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-2xl font-extrabold text-[#141414] tabular-nums">
                    {formatINR(listing.priceInr)}
                  </span>
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full ${dealTag.cls}`}
                  >
                    {dealTag.label}
                  </span>
                  {listing.status === "ACTIVE" && fresh.tier === "flash" && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#b3e464] text-[#124943] text-xs font-extrabold">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#124943] fresh-pulse-dot" />
                      <Zap className="w-3 h-3 fill-[#124943]" strokeWidth={2.2} />
                      {fresh.ageLabel}
                    </span>
                  )}
                  {listing.status === "ACTIVE" && fresh.tier === "today" && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#124943] text-white text-xs font-semibold">
                      New · {fresh.ageLabel}
                    </span>
                  )}
                </div>
                <div className="text-xs text-[#73767C] mt-1">
                  {listing.conditionGrade} ·{" "}
                  {listing.negotiable ? "Negotiable" : "Firm price"}
                </div>
                <div className="text-xs text-[#73767C] mt-0.5">
                  Posted {fresh.ageLabel} ({formatExactTimestamp(listing.createdAt)})
                  {fresh.wasBumped ? ` · Bumped ${fresh.bumpedLabel}` : ""}
                </div>
              </div>

              <button
                onClick={handleToggleSave}
                className="p-2 rounded-full border border-[#E5E7EB] hover:bg-[#F5F6F8]"
                aria-label="Save gadget"
              >
                <Heart
                  className={`w-5 h-5 ${
                    listing.isSaved
                      ? "text-rose-500 fill-rose-500"
                      : "text-[#57585A]"
                  }`}
                />
              </button>
            </div>

            <div className="rounded-lg bg-[#F5F6F8] p-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="font-semibold text-[#2C2C2D]">
                  NCR Fair Price Band
                </span>
                <span className="font-mono text-[#57585A]">
                  {formatINR(listing.fairLowInr)} – {formatINR(listing.fairHighInr)}
                </span>
              </div>
              <div className="relative h-2 rounded-full bg-slate-200">
                <div
                  className="absolute inset-0 rounded-full opacity-75"
                  style={{
                    background:
                      "linear-gradient(to right, #008F6F, #3B82F6, #F59E0B)",
                  }}
                />
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#141414] border-2 border-white shadow"
                  style={{ left: `${pct}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
              {listing.seller.aadhaarVerified && (
                <span className="px-2.5 py-1 rounded brand-pill">
                  ✓ Aadhaar Verified ({listing.seller.aadhaarLast4 || "XXXX"})
                </span>
              )}
              {listing.endUserDeclared && (
                <span className="px-2.5 py-1 rounded bg-[#F5F6F8] text-[#2C2C2D]">
                  End-User Owner
                </span>
              )}
              {listing.billAvailable && (
                <span className="px-2.5 py-1 rounded brand-pill">
                  ✓ Bill Uploaded
                </span>
              )}
              {listing.imeiChecked && (
                <span className="px-2.5 py-1 rounded bg-[#F5F6F8] text-[#2C2C2D]">
                  IMEI Checked
                </span>
              )}
            </div>

            {isOwner ? (
              <Link
                href="/dashboard"
                className="block text-center w-full brand-outline py-2.5 rounded-md text-sm font-bold"
              >
                Manage your listing →
              </Link>
            ) : (
              <div className="space-y-2.5 pt-1">
                <button
                  onClick={() => {
                    if (!user) {
                      openAuthModal();
                      return;
                    }
                    setOfferModalOpen(true);
                  }}
                  className="w-full brand-btn py-2.5 rounded-md text-sm font-bold"
                >
                  Make an Offer
                </button>
                <button
                  onClick={() => openChatDrawer(undefined, listing.id)}
                  className="w-full brand-outline py-2.5 rounded-md text-sm font-bold"
                >
                  Chat with Seller
                </button>
              </div>
            )}

            <div className="pt-3 border-t border-[#F0F1F1] text-xs text-[#57585A] flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>
                Inspect screen, IMEI &amp; battery in person before paying. Never
                scan QR codes or pay advance tokens.
              </span>
            </div>
          </div>

          {/* Seller profile */}
          <div className="rounded-xl border border-[#E5E7EB] p-4 bg-white space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[#2C2C2D] text-white font-bold flex items-center justify-center shrink-0">
                {listing.seller.avatarInitials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <span className="font-bold text-sm text-[#141414] truncate">
                    {listing.seller.name}
                  </span>
                  {listing.seller.aadhaarVerified && (
                    <BadgeCheck className="w-4 h-4 text-[#008F6F] shrink-0" />
                  )}
                </div>
                <div className="text-xs text-[#57585A] flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span>
                    {listing.seller.rating.toFixed(1)} ({listing.seller.reviewsCount}{" "}
                    reviews) · {listing.seller.dealsCount} deals
                  </span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-[#F0F1F1] text-[#57585A]">
              <div>
                Member since{" "}
                <strong className="text-[#141414]">
                  {new Date(listing.seller.createdAt).getFullYear()}
                </strong>
              </div>
              <div className="text-right">
                Response rate{" "}
                <strong className="text-[#008F6F]">
                  {listing.seller.responseRate}%
                </strong>
              </div>
            </div>
          </div>

          {!isOwner && (
            <button
              onClick={() => setReportOpen(true)}
              className="w-full py-2 rounded-lg text-xs font-semibold text-[#73767C] hover:text-rose-600 hover:bg-rose-50 transition flex items-center justify-center gap-1.5"
            >
              <Flag className="w-3.5 h-3.5" />
              Report suspected dealer, spam, or scam
            </button>
          )}
        </aside>
      </div>

      {/* Offer Modal */}
      {offerModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitOffer}
            className="w-full max-w-md rounded-xl bg-white shadow-2xl border border-[#E5E7EB] overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#F0F1F1] flex items-center justify-between">
              <h3 className="text-base font-bold text-[#141414]">Make an Offer</h3>
              <button
                type="button"
                onClick={() => setOfferModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F5F6F8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="flex justify-between p-3 rounded-lg bg-[#F5F6F8]">
                <span className="text-[#57585A]">Asking price</span>
                <span className="font-bold text-sm tabular-nums text-[#141414]">
                  {formatINR(listing.priceInr)}
                </span>
              </div>
              <label className="space-y-1.5 block">
                <span className="font-bold text-[#2C2C2D]">Your Offer (₹)</span>
                <input
                  type="number"
                  value={offerAmount}
                  onChange={(e) => setOfferAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#D7D9DB] text-lg font-extrabold tabular-nums focus:outline-none focus:border-[#008F6F]"
                />
              </label>
              <label className="space-y-1.5 block">
                <span className="font-bold text-[#2C2C2D]">Meetup Note</span>
                <input
                  value={offerNote}
                  onChange={(e) => setOfferNote(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-md border border-[#D7D9DB] focus:outline-none focus:border-[#008F6F]"
                />
              </label>
              <button
                type="submit"
                disabled={sendingOffer}
                className="w-full brand-btn py-2.5 rounded-md text-sm font-bold"
              >
                {sendingOffer ? "Sending..." : "Send Offer in Chat"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form
            onSubmit={handleReport}
            className="w-full max-w-md rounded-xl bg-white shadow-2xl border border-[#E5E7EB] overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#F0F1F1] flex items-center justify-between">
              <h3 className="text-base font-bold text-[#141414]">Report Listing</h3>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F5F6F8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <p className="text-[#57585A]">
                Listings receiving 2+ reports are automatically held for admin review.
              </p>
              <label className="space-y-1 block">
                <span className="font-bold text-[#2C2C2D]">Reason</span>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-md border border-[#D7D9DB] bg-white"
                >
                  <option value="DEALER">Suspected dealer / broker / shop</option>
                  <option value="SPAM">Spam / duplicate / promotional</option>
                  <option value="SCAM">Scam / advance UPI / QR bait</option>
                  <option value="WRONG_PRICE">Fake or misleading price</option>
                  <option value="MISSING_SPECS">Incorrect or missing specs</option>
                </select>
              </label>
              <label className="space-y-1 block">
                <span className="font-bold text-[#2C2C2D]">Details (optional)</span>
                <textarea
                  rows={2}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Share why this violates end-user rules..."
                  className="w-full px-3 py-2 rounded-md border border-[#D7D9DB]"
                />
              </label>
              <button
                type="submit"
                disabled={reporting}
                className="w-full py-2.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold"
              >
                {reporting ? "Submitting..." : "Submit Report"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Invoice Modal */}
      {billModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl bg-white shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#F0F1F1] flex items-center justify-between">
              <span className="font-bold text-sm">Invoice Proof (Redacted)</span>
              <button
                onClick={() => setBillModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F5F6F8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5">
              {listing.billUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={listing.billUrl}
                  alt="Uploaded invoice"
                  className="w-full rounded-lg border border-[#E5E7EB]"
                />
              ) : (
                <div className="rounded-lg border border-[#E5E7EB] p-5 bg-[#FAFAFB] space-y-2 text-xs font-mono">
                  <div className="flex justify-between font-bold border-b border-[#E5E7EB] pb-2">
                    <span>TAX INVOICE (REDACTED)</span>
                    <span className="text-[#008F6F]">✓ Verified</span>
                  </div>
                  <div>Device: {listing.brand} {listing.model}</div>
                  <div>Spec: {listing.storage}</div>
                  <div>Year: {listing.purchaseYear}</div>
                  <div>Serial/IMEI: {listing.imeiMasked || "Verified at meetup"}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
