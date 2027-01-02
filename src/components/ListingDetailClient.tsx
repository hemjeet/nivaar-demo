"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Camera,
  ChevronLeft,
  ChevronRight,
  FileText,
  Flag,
  Heart,
  Info,
  MailCheck,
  MapPin,
  Maximize2,
  ShieldCheck,
  Star,
  X,
  Zap,
} from "lucide-react";
import {
  CATEGORY_LABEL_MAP,
  formatExactTimestamp,
  formatINR,
  formatPriceWithTransaction,
  getListingFreshness,
} from "@/lib/constants";
import { getSpecLabel } from "@/lib/categorySpecs";
import { getCategoryFormMeta } from "@/lib/categoryFormMeta";
import type {
  CategoryConfigDTO,
  ListingDTO,
  SpecFieldConfigDTO,
  VerticalDTO,
} from "@/lib/types";
import { useApp } from "./AppProvider";

const IS_DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

const TX_LABELS: Record<string, string> = {
  SALE: "For Sale",
  RENT: "For Rent",
  LEASE: "For Lease",
  PG: "PG / Shared",
};

const SPEC_GROUP_TITLES: Record<string, { title: string; tag: string }> = {
  core: { title: "Core Specifications", tag: "Seller-provided" },
  dimensions: { title: "Dimensions & Layout", tag: "Seller-provided" },
  amenities: { title: "Furnishing & Amenities", tag: "Seller-provided" },
  ownership: { title: "Ownership & Compliance", tag: "Seller-declared" },
  condition: { title: "Condition & History", tag: "Seller-reported" },
};

function SpecSection({
  title,
  tag,
  rows,
}: {
  title: string;
  tag?: string;
  rows: Array<{ label: string; value: string; warn?: boolean; note?: string }>;
}) {
  if (rows.length === 0) return null;
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-[15px] font-bold text-[#172522]">
          {title}
        </h3>
        {tag && (
          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#EFF2EB] text-[#4B5C57]">
            {tag}
          </span>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {rows.map((row) => (
          <div
            key={row.label}
            className={`rounded-[10px] border p-3 text-[13px] flex flex-col gap-1 ${
              row.warn
                ? "bg-amber-50 border-amber-200 text-amber-900"
                : "bg-[#F7F8F4] border-[#E3E7DF]"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className={row.warn ? "font-medium" : "text-[#53615D]"}>
                {row.label}
              </span>
              <span
                className={`font-semibold text-right ${
                  row.warn ? "text-amber-900" : "text-[#172522]"
                }`}
              >
                {row.value}
              </span>
            </div>
            {row.note && (
              <span className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-0.5 self-end">
                {row.note}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ListingDetailClient({
  initialListing,
  verticalConfig,
  categoryConfig,
  specFields = [],
}: {
  initialListing: ListingDTO;
  verticalConfig?: VerticalDTO | null;
  categoryConfig?: CategoryConfigDTO | null;
  specFields?: SpecFieldConfigDTO[];
}) {
  const { user, openAuthModal, openChatDrawer, showToast } = useApp();
  const [listing, setListing] = useState<ListingDTO>(initialListing);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [legendOpen, setLegendOpen] = useState(false);

  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [offerAmount, setOfferAmount] = useState(
    String(Math.round((initialListing.priceInr * 0.94) / 500) * 500)
  );
  const [offerNote, setOfferNote] = useState(
    initialListing.meetupZone
      ? `Can inspect at ${initialListing.meetupZone}`
      : `Can inspect in ${initialListing.locality}, ${initialListing.city}`
  );
  const [sendingOffer, setSendingOffer] = useState(false);
  const [offerError, setOfferError] = useState("");

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("DEALER");
  const [reportDetails, setReportDetails] = useState("");
  const [reporting, setReporting] = useState(false);

  const verticalId = listing.verticalId || "electronics";
  const isElectronics = verticalId === "electronics";
  const tx = (listing.transactionType || "SALE").toUpperCase();
  const isRentalTx = tx === "RENT" || tx === "LEASE" || tx === "PG";
  const formattedPrice = formatPriceWithTransaction(listing.priceInr, isElectronics ? "SALE" : tx);
  const showPriceRange =
    (verticalConfig ? verticalConfig.supportsPriceEstimate : isElectronics) &&
    listing.fairHighInr > 0;
  const showConditionGrade = verticalId !== "properties";
  const showInvoiceButton =
    listing.billAvailable && (isElectronics || verticalId === "furniture-home");

  const isOwner = user?.id === listing.sellerId;
  const fresh = getListingFreshness(listing.createdAt, listing.bumpedAt);

  // Close modals/lightbox on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxOpen(false);
        setBillModalOpen(false);
        setOfferModalOpen(false);
        setReportOpen(false);
      } else if (lightboxOpen && listing.photos.length > 1) {
        if (e.key === "ArrowRight") {
          setPhotoIdx((i) => (i + 1) % listing.photos.length);
        } else if (e.key === "ArrowLeft") {
          setPhotoIdx((i) => (i - 1 + listing.photos.length) % listing.photos.length);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, listing.photos.length]);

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
      ? { label: "Below est. range", cls: "bg-[#E9F1EE] text-[#124B43]" }
      : listing.priceInr <= listing.fairHighInr
        ? { label: "Within est. range", cls: "bg-[#EFF2EB] text-[#172522]" }
        : { label: "Above est. range", cls: "bg-amber-50 text-amber-900" };

  const handleToggleSave = async () => {
    if (!user) {
      openAuthModal("login");
      showToast("Log in to save listings");
      return;
    }
    try {
      const res = await fetch(`/api/listings/${listing.id}/save`, {
        method: "POST",
      });
      if (!res.ok) {
        showToast("Could not update saved state");
        return;
      }
      const data = await res.json();
      setListing((prev) => ({
        ...prev,
        isSaved: data.saved,
        likesCount: data.likesCount,
      }));
      showToast(data.saved ? "Saved to dashboard" : "Removed from saved");
    } catch {
      showToast("Network error — try again");
    }
  };

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setOfferError("");
    if (!user) {
      openAuthModal("login");
      return;
    }
    const amt = Number(offerAmount);
    if (!amt || amt < 100) {
      setOfferError("Enter a valid offer amount of at least ₹100.");
      return;
    }
    setSendingOffer(true);
    try {
      const threadRes = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId: listing.id }),
      });
      const threadData = await threadRes.json();
      if (!threadRes.ok) {
        setOfferError(threadData.error || "Could not start offer");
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
      const msgData = await msgRes.json();
      if (!msgRes.ok) {
        setOfferError(msgData.error || "Could not send offer");
        return;
      }
      setOfferModalOpen(false);
      showToast(`Offer of ${formatINR(amt)} sent!`);
      openChatDrawer(threadData.threadId);
    } catch {
      setOfferError("Network error while sending offer. Please retry.");
    } finally {
      setSendingOffer(false);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal("login");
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
      showToast("Report submitted for admin review. Thank you!");
    } catch {
      showToast("Network error — could not submit report");
    } finally {
      setReporting(false);
    }
  };

  const activePhoto = listing.photos[photoIdx] || null;
  const specEntries = Object.entries(listing.categorySpecs || {});
  const specMetaMap = new Map(specFields.map((sf) => [sf.fieldKey, sf]));
  const meta = getCategoryFormMeta(listing.category);

  const canMakeOffer = listing.status === "ACTIVE" && listing.negotiable;
  const offerDisabledReason =
    listing.status === "SOLD"
      ? "Item sold — offers closed"
      : listing.status === "RESERVED"
        ? "Item reserved — offers paused"
        : !listing.negotiable
          ? "Firm price — offers disabled"
          : null;

  // Build sections: preserve Electronics layout verbatim, group dynamically for other verticals
  const formatDynamicVal = (key: string, val: string): string => {
    const sf = specMetaMap.get(key);
    const num = Number(val);
    if (sf?.fieldType === "number" && !Number.isNaN(num)) {
      const formatted = num.toLocaleString("en-IN");
      return sf.unit ? `${formatted} ${sf.unit}` : formatted;
    }
    if (sf?.unit && !val.toLowerCase().includes(sf.unit.toLowerCase())) {
      return `${val} ${sf.unit}`;
    }
    return val;
  };

  const electronicsCoreRows = [
    ...(listing.deviceType ? [{ label: "Device Type", value: listing.deviceType }] : []),
    { label: "Brand", value: listing.brand },
    { label: "Model", value: listing.model },
    { label: meta.primaryLabel, value: listing.storage },
    ...(listing.ram ? [{ label: "RAM", value: listing.ram }] : []),
    ...(listing.color ? [{ label: "Color / Finish", value: listing.color }] : []),
    ...specEntries.map(([k, v]) => ({
      label: specMetaMap.get(k)?.label || getSpecLabel(listing.category, k),
      value: String(v),
    })),
  ];

  const electronicsOwnershipRows = [
    { label: "Purchase Year", value: String(listing.purchaseYear) },
    { label: "Seller Type", value: "Individual End-User (declared)" },
    {
      label: "Original Invoice",
      value: listing.billAvailable ? "Declared available" : "Not available",
    },
    {
      label: "Serial / IMEI",
      value: listing.imeiMasked
        ? `${listing.imeiMasked} (seller-entered)`
        : "Verify on-device at meetup",
    },
  ];

  const electronicsConditionRows = [
    { label: "Overall Grade", value: listing.conditionGrade },
    ...(listing.batteryHealth !== null
      ? [{ label: "Battery Health", value: `${listing.batteryHealth}% (seller-reported)` }]
      : []),
    ...(listing.screenCondition && listing.screenCondition !== "N/A (No screen)"
      ? [{ label: "Screen / Display", value: listing.screenCondition }]
      : []),
    { label: "Body / Exterior", value: listing.bodyCondition },
    {
      label: "Functional Check",
      value: listing.portsOk ? "Reported working OK" : "Issue disclosed",
      warn: !listing.portsOk,
    },
  ];

  const electronicsWarrantyRows = [
    { label: "Warranty Status", value: listing.warrantyNote || "Expired" },
    { label: "Original Box", value: listing.boxAvailable ? "Included" : "Not included" },
  ];

  const electronicsRepairRows = [
    {
      label: "Previous Repairs",
      value: listing.previousRepairs
        ? listing.defectsNote || "Repair disclosed"
        : "None disclosed by seller",
      warn: listing.previousRepairs,
    },
  ];

  // Dynamic grouped rows for Vehicles / Properties / Furniture
  const groupedDynamicRows: Record<
    string,
    Array<{ label: string; value: string; warn?: boolean; note?: string }>
  > = { core: [], dimensions: [], amenities: [], ownership: [], condition: [] };

  if (!isElectronics) {
    if (listing.brand) {
      groupedDynamicRows.core.push({
        label:
          verticalId === "vehicles"
            ? "Make / Brand"
            : verticalId === "properties"
              ? "Project / Society"
              : "Brand",
        value: listing.brand,
      });
    }
    if (listing.model && verticalId !== "properties") {
      groupedDynamicRows.core.push({
        label: verticalId === "vehicles" ? "Model" : "Item / Style",
        value: listing.model,
      });
    }
    if (listing.storage && verticalId !== "properties") {
      groupedDynamicRows.core.push({
        label:
          verticalId === "vehicles"
            ? "Variant / Trim"
            : (categoryConfig?.formConfig?.primaryLabel as string) || "Variant / Size",
        value: listing.storage,
      });
    }
    if (listing.color && verticalId !== "properties") {
      groupedDynamicRows.core.push({ label: "Color / Finish", value: listing.color });
    }
    if (verticalId === "properties") {
      groupedDynamicRows.core.push({
        label: "Transaction Type",
        value: TX_LABELS[tx] || tx,
      });
    }
    for (const [k, v] of specEntries) {
      const sf = specMetaMap.get(k);
      const grp = sf?.specGroup && groupedDynamicRows[sf.specGroup] ? sf.specGroup : "core";
      const label = sf?.label || getSpecLabel(listing.category, k);
      const value = formatDynamicVal(k, String(v));
      const isRera = k === "reraId";
      groupedDynamicRows[grp].push({
        label,
        value,
        note: isRera ? "Seller-declared — not independently verified" : undefined,
      });
    }
    if (listing.purchaseYear) {
      groupedDynamicRows.ownership.push({
        label:
          verticalId === "properties"
            ? "Construction Year"
            : verticalId === "vehicles"
              ? "Model / Reg. Year"
              : "Approx. Purchase Year",
        value: String(listing.purchaseYear),
      });
    }
    groupedDynamicRows.ownership.push({
      label: "Seller Type",
      value: "Individual Owner (declared)",
    });
    if (verticalId === "furniture-home") {
      groupedDynamicRows.ownership.push({
        label: "Purchase Invoice",
        value: listing.billAvailable ? "Declared available" : "Not available",
      });
    }
    if (showConditionGrade && listing.conditionGrade) {
      groupedDynamicRows.condition.unshift({
        label: "Overall Grade",
        value: listing.conditionGrade,
      });
    }
    if (verticalId === "vehicles" || verticalId === "furniture-home") {
      if (listing.previousRepairs || (listing.defectsNote && listing.defectsNote !== "None disclosed")) {
        groupedDynamicRows.condition.push({
          label: verticalId === "vehicles" ? "Repairs / Disclosures" : "Wear / Repairs",
          value: listing.defectsNote || "Repair disclosed",
          warn: listing.previousRepairs,
        });
      }
    }
  }

  const safetyCopy =
    verticalConfig?.safetyNotice ||
    "Meet at CCTV-covered public exchange zones (Metro/Malls). Test screen, ports, battery & serial in person before paying — never scan QR codes or send advance tokens.";

  const categoryLabel =
    categoryConfig?.label || CATEGORY_LABEL_MAP[listing.category] || listing.category;

  return (
    <div className="max-w-[1240px] mx-auto px-4 py-6 pb-28 lg:pb-12 space-y-6">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="text-[13px] text-[#53615D] flex items-center gap-1.5 flex-wrap"
      >
        <Link href="/" className="hover:text-[#124B43] font-medium">
          Home
        </Link>
        {!isElectronics && verticalConfig && (
          <>
            <span>/</span>
            <Link
              href={`/?vertical=${verticalConfig.id}`}
              className="hover:text-[#124B43]"
            >
              {verticalConfig.shortLabel}
            </Link>
          </>
        )}
        <span>/</span>
        <Link
          href={`/?${!isElectronics ? `vertical=${verticalId}&` : ""}category=${listing.category}`}
          className="hover:text-[#124B43]"
        >
          {categoryLabel}
        </Link>
        <span>/</span>
        <span className="text-[#172522] font-medium truncate">{listing.title}</span>
      </nav>

      {listing.approvalStatus !== "APPROVED" && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-[13px] text-amber-900">
          <strong>Moderation Status: {listing.approvalStatus}</strong>
          {listing.moderationNote ? ` — ${listing.moderationNote}` : ""}
        </div>
      )}

      {verticalConfig && verticalConfig.rolloutStage !== "public" && (
        <div className="p-3 rounded-xl bg-[#E9F1EE] border border-[#124B43]/25 text-[12px] text-[#124B43]">
          <strong>Preview ({verticalConfig.rolloutStage === "admin_only" ? "Admin Only" : "Beta"}):</strong>{" "}
          This listing belongs to the <strong>{verticalConfig.label}</strong> vertical, which is currently staged for review before public rollout.
        </div>
      )}

      {/* Two-Column Desktop Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Promoted Title & Overview Header */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {listing.status !== "ACTIVE" ? (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold text-white uppercase ${
                    listing.status === "RESERVED" ? "bg-amber-600" : "bg-rose-600"
                  }`}
                >
                  {listing.status}
                </span>
              ) : fresh.tier === "flash" ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#B9EA66] text-[#172522] text-xs font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#124B43] fresh-pulse-dot" />
                  <Zap className="w-3 h-3 fill-[#124B43] text-[#124B43]" />
                  Listed {fresh.ageLabel}
                </span>
              ) : fresh.tier === "today" ? (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#124B43] text-white text-xs font-semibold">
                  Listed {fresh.ageLabel}
                </span>
              ) : null}

              {(verticalId === "properties" || tx !== "SALE") && (
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#124B43] text-white">
                  {TX_LABELS[tx] || tx}
                </span>
              )}

              {showConditionGrade && listing.conditionGrade && (
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-[#EFF2EB] text-[#4B5C57]">
                  {listing.conditionGrade}
                </span>
              )}
              <span className="text-xs font-medium px-2.5 py-0.5 rounded-full brand-pill">
                Seller-Provided Details
              </span>
            </div>

            <h1 className="font-heading text-[24px] sm:text-[30px] font-extrabold text-[#172522] tracking-tight leading-tight">
              {listing.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#53615D]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-4 h-4 text-[#124B43]" />
                {listing.locality}, {listing.city}
              </span>
              <span>
                Posted {fresh.ageLabel} ({formatExactTimestamp(listing.createdAt)})
                {fresh.wasBumped ? ` · Updated ${fresh.bumpedLabel}` : ""}
              </span>
            </div>
          </div>

          {/* Product Gallery with Lightbox */}
          <div className="space-y-3">
            <div className="relative card-surface overflow-hidden bg-[#EFF2EB] aspect-[4/3] max-h-[480px] w-full flex items-center justify-center group">
              {activePhoto ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activePhoto}
                    alt={`${listing.title} — photo ${photoIdx + 1}`}
                    onClick={() => setLightboxOpen(true)}
                    className="w-full h-full object-cover cursor-zoom-in"
                  />
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    aria-label="Enlarge product image"
                    className="absolute top-3 right-3 px-2.5 py-1.5 rounded-lg bg-[#172522]/80 text-white text-xs font-medium flex items-center gap-1.5 hover:bg-[#172522] transition"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Enlarge</span>
                  </button>
                </>
              ) : (
                <div className="p-8 text-center flex flex-col items-center text-[#53615D]">
                  <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-xs mb-2">
                    <Camera className="w-6 h-6" />
                  </div>
                  <div className="font-heading font-bold text-[#172522]">
                    {listing.brand || listing.model || listing.title}
                  </div>
                  <div className="text-[13px] mt-0.5">
                    No photos uploaded yet — request live photos in chat
                  </div>
                </div>
              )}

              {listing.photos.length > 0 && (
                <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
                  {IS_DEMO && activePhoto?.startsWith("/seed/") && (
                    <span className="px-2 py-1 rounded-md bg-[#172522]/75 text-white text-[11px] font-medium">
                      Sample photo
                    </span>
                  )}
                  <span className="px-2.5 py-1 rounded-md bg-[#172522]/80 text-white text-xs font-semibold tabular-nums">
                    {photoIdx + 1} / {listing.photos.length} photos
                  </span>
                </div>
              )}

              {showInvoiceButton && (
                <button
                  type="button"
                  onClick={() => setBillModalOpen(true)}
                  className="absolute bottom-3 left-3 px-3 py-1.5 rounded-lg bg-white/95 text-xs font-semibold text-[#124B43] shadow-xs flex items-center gap-1.5 hover:bg-white"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Invoice Status
                </button>
              )}
            </div>

            {listing.photos.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto scrollbar-none pb-1">
                {listing.photos.map((url, idx) => (
                  <button
                    key={url + idx}
                    type="button"
                    onClick={() => setPhotoIdx(idx)}
                    aria-label={`View photo ${idx + 1}`}
                    className={`w-20 h-16 rounded-[10px] overflow-hidden border-2 shrink-0 transition ${
                      idx === photoIdx
                        ? "border-[#124B43]"
                        : "border-transparent opacity-75 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Grouped Product Specifications */}
          <section className="card-surface p-5 sm:p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFF2EB]">
              <div>
                <h2 className="font-heading text-[20px] font-bold text-[#172522]">
                  {verticalId === "properties"
                    ? "Property Details"
                    : verticalId === "vehicles"
                      ? "Vehicle Specifications"
                      : "Product Specifications"}
                </h2>
                <p className="text-[13px] text-[#53615D]">
                  All details below are seller-provided unless explicitly marked verified.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLegendOpen((v) => !v)}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#124B43] hover:underline"
              >
                <Info className="w-3.5 h-3.5" />
                What do badges mean?
              </button>
            </div>

            {legendOpen && (
              <div className="rounded-[10px] bg-[#E9F1EE] p-4 text-[13px] text-[#172522] space-y-2">
                <div>
                  <strong>Email Verified:</strong> Seller confirmed inbox ownership
                  via a 6-digit email OTP. This does <strong>not</strong> represent
                  government ID verification.
                </div>
                {verticalId === "properties" && (
                  <div>
                    <strong>RERA ID (if shown):</strong> Always seller-declared and not
                    independently verified by Nivaar. Check directly on your state RERA
                    portal before transacting.
                  </div>
                )}
                {verticalId === "vehicles" && (
                  <div>
                    <strong>Privacy Safeguard:</strong> Full registration plates,
                    chassis/VIN numbers, and RC documents are never publicly displayed.
                    Verify original RC &amp; challans in person.
                  </div>
                )}
                {isElectronics && (
                  <div>
                    <strong>Invoice Declared / Serial:</strong> Seller-provided reference
                    only — verify the device and matching invoice independently at meetup.
                  </div>
                )}
                <div>
                  <strong>Condition &amp; Details:</strong> Seller-declared checklist.
                  Nivaar does not physically inspect items prior to listing.
                </div>
                {IS_DEMO && (
                  <div className="pt-1 text-[12px] text-[#4B5C57]">
                    <strong>Demo note:</strong> Verification badges, reviews, and
                    transaction counts on this demo site are simulated sample data.
                  </div>
                )}
              </div>
            )}

            {isElectronics ? (
              <>
                <SpecSection title="Core Specifications" tag="Seller-provided" rows={electronicsCoreRows} />
                <SpecSection title="Purchase & Ownership" tag="Seller-provided" rows={electronicsOwnershipRows} />
                <SpecSection title="Battery & Functional Condition" tag="Seller-reported" rows={electronicsConditionRows} />
                <SpecSection title="Warranty & Accessories" tag="Seller-provided" rows={electronicsWarrantyRows} />
                <SpecSection title="Repair History" tag="Disclosed by seller" rows={electronicsRepairRows} />
              </>
            ) : (
              <>
                {["core", "dimensions", "amenities", "ownership", "condition"].map((grp) => (
                  <SpecSection
                    key={grp}
                    title={SPEC_GROUP_TITLES[grp]?.title || grp}
                    tag={SPEC_GROUP_TITLES[grp]?.tag}
                    rows={groupedDynamicRows[grp] || []}
                  />
                ))}
              </>
            )}

            <div className="pt-3 border-t border-[#EFF2EB] space-y-1.5">
              <h3 className="font-heading text-[15px] font-bold text-[#172522]">
                Seller Description
              </h3>
              <p className="text-[14px] text-[#4B5C57] leading-relaxed whitespace-pre-line">
                {listing.description}
              </p>
            </div>
          </section>

          {/* Location & Optional Public Meetup Zone */}
          <section className="card-surface p-5 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-[18px] font-bold text-[#172522]">
                {listing.meetupZone
                  ? "Approximate Location & Meetup Zone"
                  : "Approximate Location"}
              </h2>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full brand-pill">
                {verticalId === "properties" ? "Exact Door No. Private" : "Daylight Inspection Recommended"}
              </span>
            </div>
            <div className="rounded-[12px] overflow-hidden border border-[#E3E7DF]">
              <div
                className="relative h-40 flex items-center justify-center"
                style={{
                  backgroundColor: "#EFF2EB",
                  backgroundImage:
                    "linear-gradient(to right, rgba(18,75,67,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(18,75,67,0.08) 1px, transparent 1px)",
                  backgroundSize: "28px 28px",
                }}
              >
                <div className="relative flex flex-col items-center px-4 text-center">
                  <div className="relative flex items-center justify-center">
                    <span className="absolute w-10 h-10 rounded-full bg-[#124B43]/25 pulse-pin" />
                    <div className="w-9 h-9 rounded-full bg-[#124B43] text-white flex items-center justify-center shadow-md border-2 border-white">
                      <MapPin className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-2 px-3 py-1 rounded-full bg-white shadow-xs border border-[#E3E7DF] text-[13px] font-semibold text-[#172522]">
                    {listing.meetupZone || `${listing.locality}, ${listing.city}`}
                  </div>
                </div>
              </div>
              <div className="px-4 py-3 bg-white flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#53615D]">
                <span>
                  <strong className="text-[#172522]">
                    {listing.locality}, {listing.city}
                  </strong>
                  {listing.meetupZone ? "" : " · Coordinate inspection in chat"}
                </span>
                <span>Verify in person before paying</span>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Sticky Action + Price Estimate (if supported) + Seller Profile */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
          <div className="card-surface p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="price-text text-[28px] font-extrabold text-[#172522] tabular-nums leading-none">
                    {formattedPrice}
                  </span>
                  {showPriceRange && (
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${dealTag.cls}`}
                    >
                      {dealTag.label}
                    </span>
                  )}
                </div>
                <div className="text-[13px] text-[#53615D] mt-1.5">
                  {showConditionGrade && listing.conditionGrade
                    ? `${listing.conditionGrade} · `
                    : verticalId === "properties"
                      ? `${TX_LABELS[tx] || tx} · `
                      : ""}
                  {listing.negotiable ? "Open to offers" : "Firm price"}
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleSave}
                className={`w-10 h-10 rounded-full border inline-flex items-center justify-center shrink-0 transition ${
                  listing.isSaved
                    ? "border-rose-200 bg-rose-50 text-rose-600"
                    : "border-[#E3E7DF] bg-white text-[#53615D] hover:border-rose-200 hover:text-rose-600"
                }`}
                aria-label={listing.isSaved ? "Remove from saved" : "Save listing"}
              >
                <Heart
                  className={`w-5 h-5 ${listing.isSaved ? "fill-rose-500 text-rose-500" : ""}`}
                />
              </button>
            </div>

            {/* Fair Price Estimate Box — ONLY when vertical supports depreciation estimates */}
            {showPriceRange && (
              <div className="rounded-[12px] bg-[#F7F8F4] border border-[#E3E7DF] p-3.5 space-y-2.5 text-[13px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#172522]">
                    Estimated Price Range
                  </span>
                  <span className="font-semibold text-[#124B43] tabular-nums">
                    {formatINR(listing.fairLowInr)} – {formatINR(listing.fairHighInr)}
                  </span>
                </div>
                <div className="relative h-2 rounded-full bg-[#DCE2D7]">
                  <div
                    className="absolute inset-0 rounded-full"
                    style={{
                      background:
                        "linear-gradient(to right, #124B43, #6CA866, #D97706)",
                    }}
                  />
                  <div
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#172522] border-2 border-white shadow-sm"
                    style={{ left: `${pct}%` }}
                    aria-label="Asking price position"
                  />
                </div>
                <p className="text-[12px] text-[#53615D] leading-snug">
                  Source: Benchmark depreciation estimate (limited local transaction data).
                  Use as a guide only — not a guaranteed market valuation.
                </p>
              </div>
            )}

            {/* Accurate Verification Chips (Email Verified only for MVP) */}
            <div className="flex flex-wrap gap-1.5 text-[12px] font-medium">
              {listing.seller.emailVerified && (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full brand-pill"
                  title="Inbox confirmed via email OTP — not government ID verification"
                >
                  <MailCheck className="w-3.5 h-3.5" />
                  Email Verified
                </span>
              )}
              {listing.endUserDeclared && (
                <span className="px-2.5 py-1 rounded-full bg-[#EFF2EB] text-[#4B5C57]">
                  Owner Declared
                </span>
              )}
              {showInvoiceButton && (
                <span className="px-2.5 py-1 rounded-full bg-[#EFF2EB] text-[#4B5C57]">
                  Invoice Declared
                </span>
              )}
              {isElectronics && listing.imeiMasked && (
                <span className="px-2.5 py-1 rounded-full bg-[#EFF2EB] text-[#4B5C57]">
                  Serial Provided
                </span>
              )}
            </div>

            {isOwner ? (
              <Link
                href="/dashboard"
                className="block text-center w-full brand-outline py-2.5 rounded-[10px] text-[14px]"
              >
                Manage your listing →
              </Link>
            ) : (
              <div className="hidden lg:block space-y-2.5 pt-1">
                {canMakeOffer ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        openAuthModal("login");
                        return;
                      }
                      setOfferError("");
                      setOfferModalOpen(true);
                    }}
                    className="w-full brand-btn py-2.5 rounded-[10px] text-[14px]"
                  >
                    {isRentalTx ? "Send Monthly Offer" : "Make an Offer"}
                  </button>
                ) : (
                  <div className="w-full py-2.5 px-3 rounded-[10px] bg-[#EFF2EB] text-[#53615D] text-[13px] font-medium text-center border border-[#E3E7DF]">
                    {offerDisabledReason}
                  </div>
                )}
                {listing.status !== "SOLD" && (
                  <button
                    type="button"
                    onClick={() => openChatDrawer(undefined, listing.id)}
                    className="w-full brand-outline py-2.5 rounded-[10px] text-[14px]"
                  >
                    Chat with Seller
                  </button>
                )}
              </div>
            )}

            <div className="pt-3 border-t border-[#EFF2EB] text-[12px] text-[#53615D] flex items-start gap-2 leading-relaxed">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#124B43]" />
              <span>{safetyCopy}</span>
            </div>
          </div>

          {/* Seller Profile */}
          <div className="card-surface p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[#124B43] text-white font-bold flex items-center justify-center shrink-0">
                {listing.seller.avatarInitials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-heading font-bold text-[15px] text-[#172522] truncate">
                    {listing.seller.name}
                  </span>
                  {listing.seller.emailVerified && (
                    <MailCheck
                      className="w-4 h-4 text-[#124B43] shrink-0"
                      aria-label="Email Verified"
                    />
                  )}
                </div>
                <div className="text-[12px] text-[#53615D]">
                  {listing.seller.emailVerified
                    ? "Email Verified"
                    : "Email Verification Pending"}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[13px] pt-2.5 border-t border-[#EFF2EB] text-[#53615D]">
              <div>
                Member since{" "}
                <strong className="text-[#172522]">
                  {new Date(listing.seller.createdAt).getFullYear()}
                </strong>
              </div>
              {listing.seller.reviewsCount > 0 ? (
                <div className="text-right inline-flex items-center justify-end gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <strong className="text-[#172522]">
                    {listing.seller.rating.toFixed(1)}
                  </strong>
                  <span>({listing.seller.reviewsCount})</span>
                </div>
              ) : (
                <div className="text-right">New member</div>
              )}
            </div>

            {IS_DEMO && (
              <div className="text-[11px] text-[#667570] bg-[#F7F8F4] px-2.5 py-1.5 rounded-lg">
                Demo sandbox: reputation, reviews &amp; history shown are simulated sample data.
              </div>
            )}
          </div>

          {!isOwner && (
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="w-full py-2.5 rounded-[10px] border border-[#E3E7DF] bg-white text-[13px] font-medium text-[#53615D] hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50 transition flex items-center justify-center gap-1.5"
            >
              <Flag className="w-3.5 h-3.5" />
              Report suspected broker/dealer, spam, or scam
            </button>
          )}
        </aside>
      </div>

      {/* Mobile Sticky Action Bar */}
      {!isOwner && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-sm border-t border-[#E3E7DF] px-4 py-3 flex items-center gap-2.5 shadow-[0_-4px_16px_rgba(23,37,34,0.06)]">
          <div className="min-w-0 pr-1">
            <div className="price-text text-[17px] font-extrabold text-[#172522] tabular-nums leading-tight">
              {formattedPrice}
            </div>
            <div className="text-[11px] text-[#53615D] truncate">
              {showConditionGrade ? listing.conditionGrade : TX_LABELS[tx] || tx}
            </div>
          </div>
          {listing.status !== "SOLD" && (
            <button
              type="button"
              onClick={() => openChatDrawer(undefined, listing.id)}
              className="flex-1 brand-outline py-2.5 rounded-[10px] text-[13px]"
            >
              Chat
            </button>
          )}
          {canMakeOffer ? (
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  openAuthModal("login");
                  return;
                }
                setOfferError("");
                setOfferModalOpen(true);
              }}
              className="flex-1 brand-btn py-2.5 rounded-[10px] text-[13px]"
            >
              Make Offer
            </button>
          ) : (
            <span className="flex-1 py-2.5 px-2 rounded-[10px] bg-[#EFF2EB] text-[#53615D] text-[12px] font-medium text-center border border-[#E3E7DF]">
              {offerDisabledReason}
            </span>
          )}
        </div>
      )}

      {/* Image Lightbox Modal */}
      {lightboxOpen && activePhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged product photo"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close lightbox"
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white"
          >
            <X className="w-5 h-5" />
          </button>
          {listing.photos.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous photo"
                onClick={(e) => {
                  e.stopPropagation();
                  setPhotoIdx(
                    (i) => (i - 1 + listing.photos.length) % listing.photos.length
                  );
                }}
                className="absolute left-3 sm:left-6 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={(e) => {
                  e.stopPropagation();
                  setPhotoIdx((i) => (i + 1) % listing.photos.length);
                }}
                className="absolute right-3 sm:right-6 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activePhoto}
            alt={listing.title}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[86vh] max-w-[92vw] rounded-lg object-contain"
          />
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/60 text-white text-xs tabular-nums">
            {photoIdx + 1} / {listing.photos.length}
          </div>
        </div>
      )}

      {/* Offer Modal */}
      {offerModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitOffer}
            className="w-full max-w-md card-surface shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#EFF2EB] flex items-center justify-between">
              <h3 className="font-heading text-base font-bold text-[#172522]">
                {isRentalTx ? "Send Monthly Offer" : "Make an Offer"}
              </h3>
              <button
                type="button"
                onClick={() => setOfferModalOpen(false)}
                aria-label="Close offer modal"
                className="p-1.5 rounded-full hover:bg-[#EFF2EB]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-[13px]">
              <div className="flex justify-between p-3 rounded-[10px] bg-[#F7F8F4]">
                <span className="text-[#53615D]">Asking price</span>
                <span className="price-text font-bold text-sm tabular-nums text-[#172522]">
                  {formattedPrice}
                </span>
              </div>
              <label className="space-y-1.5 block">
                <span className="font-semibold text-[#172522]">
                  {isRentalTx ? "Your Monthly Offer (₹/mo)" : "Your Offer (₹)"}
                </span>
                <input
                  type="number"
                  min={100}
                  required
                  value={offerAmount}
                  onChange={(e) => setOfferAmount(e.target.value)}
                  className="input-field text-lg font-extrabold tabular-nums price-text"
                />
              </label>
              <label className="space-y-1.5 block">
                <span className="font-semibold text-[#172522]">Note</span>
                <input
                  value={offerNote}
                  onChange={(e) => setOfferNote(e.target.value)}
                  className="input-field"
                />
              </label>
              {offerError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[13px]">
                  {offerError}
                </div>
              )}
              <button
                type="submit"
                disabled={sendingOffer}
                className="w-full brand-btn py-2.5 rounded-[10px] text-[14px]"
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
            className="w-full max-w-md card-surface shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#EFF2EB] flex items-center justify-between">
              <h3 className="font-heading text-base font-bold text-[#172522]">
                Report Listing
              </h3>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                aria-label="Close report modal"
                className="p-1.5 rounded-full hover:bg-[#EFF2EB]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-[13px]">
              <p className="text-[#53615D]">
                Listings receiving 2+ reports are automatically held for admin review.
              </p>
              <label className="space-y-1 block">
                <span className="font-semibold text-[#172522]">Reason</span>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="input-field"
                >
                  <option value="DEALER">Suspected dealer / broker / shop</option>
                  <option value="SPAM">Spam / duplicate / promotional</option>
                  <option value="SCAM">Scam / advance UPI / QR bait</option>
                  <option value="WRONG_PRICE">Fake or misleading price</option>
                  <option value="MISSING_SPECS">Incorrect or missing specs</option>
                </select>
              </label>
              <label className="space-y-1 block">
                <span className="font-semibold text-[#172522]">
                  Details (optional)
                </span>
                <textarea
                  rows={2}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Share why this violates end-user rules..."
                  className="input-field"
                />
              </label>
              <button
                type="submit"
                disabled={reporting}
                className="w-full py-2.5 rounded-[10px] bg-rose-600 hover:bg-rose-700 text-white text-[14px] font-semibold"
              >
                {reporting ? "Submitting..." : "Submit Report"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Invoice Status Modal */}
      {billModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md card-surface shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#EFF2EB] flex items-center justify-between">
              <span className="font-heading font-bold text-sm text-[#172522]">
                Purchase Invoice Status
              </span>
              <button
                type="button"
                onClick={() => setBillModalOpen(false)}
                aria-label="Close invoice modal"
                className="p-1.5 rounded-full hover:bg-[#EFF2EB]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-[13px] text-[#4B5C57]">
              <div className="rounded-[10px] border border-[#E3E7DF] p-4 bg-[#F7F8F4] space-y-2">
                <div className="flex items-center justify-between font-semibold text-[#172522] border-b border-[#E3E7DF] pb-2">
                  <span>Seller-Declared Invoice</span>
                  <span className="text-[#124B43]">Redacted for privacy</span>
                </div>
                <div>
                  Item:{" "}
                  <strong className="text-[#172522]">
                    {listing.brand} {listing.model}
                  </strong>
                </div>
                {listing.storage && <div>Spec: {listing.storage}</div>}
                <div>Purchase Year: {listing.purchaseYear}</div>
                {isElectronics && (
                  <div>
                    Serial / IMEI: {listing.imeiMasked || "Verify on-device at meetup"}
                  </div>
                )}
              </div>
              <p className="text-[12px] text-[#53615D] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Personal buyer details, addresses, and full invoice images are hidden
                  to protect privacy. Always ask to inspect the matching invoice during
                  your in-person meetup.
                </span>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
