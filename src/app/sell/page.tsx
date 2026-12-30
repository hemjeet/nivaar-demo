"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BadgeCheck,
  Camera,
  CheckCircle2,
  FileText,
  MapPin,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import {
  CATEGORIES,
  CONDITION_GRADES,
  MEETUP_ZONES,
  NCR_CITIES,
  formatINR,
} from "@/lib/constants";
import {
  getSpecFieldsForCategory,
  validateCategorySpecs,
} from "@/lib/categorySpecs";
import type { RealisticPriceSuggestion } from "@/lib/pricing";
import { useApp } from "@/components/AppProvider";

export default function SellPage() {
  const router = useRouter();
  const { user, openAuthModal, showToast } = useApp();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  // Step 1 — Device + MANDATORY category-specific specs
  const [category, setCategory] = useState<string>("phones");
  const [brand, setBrand] = useState("Apple");
  const [model, setModel] = useState("");
  const [storage, setStorage] = useState("256GB");
  const [ram, setRam] = useState("");
  const [purchaseYear, setPurchaseYear] = useState(2024);
  const [imeiMasked, setImeiMasked] = useState("");
  const [categorySpecs, setCategorySpecs] = useState<Record<string, string>>({});

  // Step 2 — Condition & Bill
  const [conditionGrade, setConditionGrade] =
    useState<(typeof CONDITION_GRADES)[number]>("Like New");
  const [screenCondition, setScreenCondition] = useState("Flawless");
  const [bodyCondition, setBodyCondition] = useState("Zero dents or scratches");
  const [batteryHealth, setBatteryHealth] = useState<number>(92);
  const [portsOk, setPortsOk] = useState(true);
  const [previousRepairs, setPreviousRepairs] = useState(false);
  const [defectsNote, setDefectsNote] = useState("");
  const [billAvailable, setBillAvailable] = useState(true);
  const [billUrl, setBillUrl] = useState<string | null>(null);
  const [boxAvailable, setBoxAvailable] = useState(true);
  const [warrantyActive, setWarrantyActive] = useState(false);
  const [warrantyNote, setWarrantyNote] = useState("Under Warranty (6 mo left)");

  // Step 3 — Realistic Pricing Suggestion
  const [priceInr, setPriceInr] = useState<number>(52000);
  const [negotiable, setNegotiable] = useState(true);
  const [priceHint, setPriceHint] = useState<RealisticPriceSuggestion | null>(null);

  // Step 4 — Photos, Meetup & End-User Declaration
  const [photos, setPhotos] = useState<string[]>([]);
  const [city, setCity] = useState<string>("Gurugram");
  const [locality, setLocality] = useState("");
  const [meetupZone, setMeetupZone] = useState(MEETUP_ZONES.Gurugram[0]);
  const [description, setDescription] = useState("");
  const [endUserDeclared, setEndUserDeclared] = useState(false);

  const hasBatteryField = ["phones", "laptops", "audio"].includes(category);
  const specDefs = getSpecFieldsForCategory(category);
  const specValidation = validateCategorySpecs(category, categorySpecs);
  const completedSpecCount = specDefs.length - specValidation.missing.length;

  // Reset category-specific inputs whenever category switches
  const handleCategoryChange = (next: string) => {
    setCategory(next);
    setCategorySpecs({});
  };

  // Live realistic price suggestion from server (benchmarks + real NCR DB comps)
  useEffect(() => {
    const t = setTimeout(async () => {
      const sp = new URLSearchParams({
        category,
        brand,
        model,
        purchaseYear: String(purchaseYear),
        conditionGrade,
        billAvailable: String(billAvailable),
        warrantyActive: String(warrantyActive),
        previousRepairs: String(previousRepairs),
        askingPrice: String(priceInr || 0),
      });
      if (hasBatteryField) sp.set("batteryHealth", String(batteryHealth));
      const res = await fetch(`/api/pricing/suggest?${sp.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setPriceHint(data.suggestion);
      }
    }, 240);
    return () => clearTimeout(t);
  }, [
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

  const uploadFile = async (file: File, target: "photo" | "bill") => {
    if (!user) {
      openAuthModal();
      showToast("Sign in to upload photos");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", target);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed");
        return;
      }
      if (target === "bill") {
        setBillUrl(data.url);
        setBillAvailable(true);
        showToast("Invoice preview attached");
      } else {
        setPhotos((prev) => [...prev, data.url].slice(0, 6));
        showToast("Photo uploaded");
      }
    } finally {
      setUploading(false);
    }
  };

  const handleNextFromStep1 = () => {
    if (!brand.trim() || !model.trim() || !storage.trim()) {
      setError("Brand, Model, and Storage/Primary Spec are mandatory.");
      return;
    }
    if (!specValidation.ok) {
      setError(
        `Complete mandatory ${category} fields before continuing: ${specValidation.missing.join(", ")}`
      );
      return;
    }
    setError("");
    setStep(2);
  };

  const handlePublish = async () => {
    if (!user) {
      openAuthModal();
      return;
    }
    if (!user.aadhaarVerified) {
      router.push("/verify");
      return;
    }
    if (!specValidation.ok) {
      setStep(1);
      setError(`Missing mandatory specs: ${specValidation.missing.join(", ")}`);
      return;
    }
    if (!endUserDeclared) {
      setError(
        "Please confirm you are an individual owner (no dealers/brokers allowed)."
      );
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const computedTitle = `${brand.trim()} ${model.trim()} ${storage.trim()}`.trim();
      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          brand,
          model,
          title: computedTitle,
          description:
            description.trim() ||
            `Personal ${brand} ${model} (${storage}) available for in-person inspection at ${meetupZone}, ${city}.`,
          storage,
          ram,
          purchaseYear,
          categorySpecs,
          priceInr,
          negotiable,
          conditionGrade,
          batteryHealth: hasBatteryField ? batteryHealth : null,
          billAvailable,
          billUrl,
          boxAvailable,
          warrantyActive,
          warrantyNote: warrantyActive ? warrantyNote : "Expired",
          imeiMasked,
          imeiChecked: imeiMasked.trim().length >= 4,
          screenCondition,
          bodyCondition,
          portsOk,
          previousRepairs,
          defectsNote:
            defectsNote.trim() ||
            (previousRepairs ? "Previous repair disclosed" : "None disclosed"),
          endUserDeclared: true,
          city,
          locality: locality.trim() || "Central Sector",
          meetupZone,
          photos,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not publish listing");
        return;
      }
      if (data.heldForReview) {
        showToast("Submitted for moderation review before going live");
        router.push("/dashboard");
      } else {
        showToast("Approved & published live!");
        router.push(`/listings/${data.listing.id}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabels = [
    "1. Device & Mandatory Specs",
    "2. Condition & Bill",
    "3. Realistic Pricing",
    "4. Photos & Declaration",
  ];

  return (
    <div className="max-w-[920px] mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#141414]">Post a Gadget</h1>
          <p className="text-xs text-[#57585A] mt-0.5">
            No spam · No ads · End-users only · Max 3 active listings per verified user.
          </p>
        </div>
        {user?.aadhaarVerified && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold brand-pill">
            <BadgeCheck className="w-4 h-4" />
            Aadhaar Verified (•••• {user.aadhaarLast4 || "XXXX"})
          </span>
        )}
      </div>

      {/* Hard Verification Gate Banner */}
      {!user ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
          <span>
            <strong>Verified Users Only:</strong> Sign in and complete Aadhaar verification
            before posting a listing.
          </span>
          <button
            onClick={() => openAuthModal()}
            className="brand-btn px-4 py-2 rounded-md font-bold"
          >
            Sign in
          </button>
        </div>
      ) : !user.aadhaarVerified ? (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
          <span>
            <strong>Aadhaar Verification Required:</strong> To block spam &amp; dealers,
            verify your account before publishing.
          </span>
          <Link
            href="/verify"
            className="brand-btn px-4 py-2 rounded-md font-bold shrink-0"
          >
            Verify Aadhaar Now →
          </Link>
        </div>
      ) : null}

      {/* Progress Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {stepLabels.map((lbl, idx) => {
          const n = idx + 1;
          const active = n === step;
          const done = n < step;
          return (
            <button
              key={lbl}
              type="button"
              onClick={() => setStep(n)}
              className="text-left space-y-1.5"
            >
              <div
                className={`h-1.5 rounded-full transition ${
                  done || active ? "bg-[#008F6F]" : "bg-[#E5E7EB]"
                }`}
              />
              <div
                className={`text-xs font-semibold ${
                  active ? "text-[#141414]" : "text-[#73767C]"
                }`}
              >
                {lbl}
              </div>
            </button>
          );
        })}
      </div>

      {/* Form Card */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5 shadow-xs">
        {step === 1 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#141414]">
                Category &amp; Mandatory Specs
              </h2>
              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                  specValidation.ok
                    ? "brand-pill"
                    : "bg-amber-50 text-amber-800"
                }`}
              >
                {completedSpecCount}/{specDefs.length} category fields complete
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {CATEGORIES.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => handleCategoryChange(c.id)}
                  className={`px-3 py-3 rounded-lg border text-left text-xs font-semibold transition ${
                    category === c.id
                      ? "border-[#008F6F] bg-[#EAF8F4] text-[#00664F]"
                      : "border-[#E5E7EB] bg-white text-[#2C2C2D] hover:border-[#CBD5E1]"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <label className="space-y-1 block">
                <span className="font-bold text-[#2C2C2D]">Brand *</span>
                <input
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Apple, Samsung, Sony, ASUS..."
                  className="w-full px-3 py-2.5 rounded-md border border-[#D7D9DB] focus:outline-none focus:border-[#008F6F]"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-bold text-[#2C2C2D]">Model *</span>
                <input
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="e.g. iPhone 15 Pro, MacBook Air M2"
                  className="w-full px-3 py-2.5 rounded-md border border-[#D7D9DB] focus:outline-none focus:border-[#008F6F]"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-bold text-[#2C2C2D]">Storage / Primary Spec *</span>
                <input
                  value={storage}
                  onChange={(e) => setStorage(e.target.value)}
                  placeholder="256GB, 12GB GDDR6X, 24.2MP..."
                  className="w-full px-3 py-2.5 rounded-md border border-[#D7D9DB] focus:outline-none focus:border-[#008F6F]"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-bold text-[#2C2C2D]">RAM / Extra Spec</span>
                <input
                  value={ram}
                  onChange={(e) => setRam(e.target.value)}
                  placeholder="8GB, 16GB..."
                  className="w-full px-3 py-2.5 rounded-md border border-[#D7D9DB] focus:outline-none focus:border-[#008F6F]"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-bold text-[#2C2C2D]">Purchase Year *</span>
                <select
                  value={purchaseYear}
                  onChange={(e) => setPurchaseYear(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-md border border-[#D7D9DB] bg-white"
                >
                  {[2026, 2025, 2024, 2023, 2022, 2021, 2020].map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 block">
                <span className="font-bold text-[#2C2C2D]">
                  IMEI / Serial (masked publicly)
                </span>
                <input
                  value={imeiMasked}
                  onChange={(e) => setImeiMasked(e.target.value)}
                  placeholder="e.g. 3568••••492"
                  className="w-full px-3 py-2.5 rounded-md border border-[#D7D9DB] font-mono"
                />
              </label>
            </div>

            {/* Category-Specific Mandatory Fields */}
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] p-4 space-y-3">
              <div className="text-xs font-bold text-[#00664F] uppercase tracking-wider">
                Mandatory fields for {CATEGORIES.find((c) => c.id === category)?.label} (required before approval)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {specDefs.map((field) => (
                  <label key={field.key} className="space-y-1 block">
                    <span className="font-bold text-[#2C2C2D]">
                      {field.label} <span className="text-rose-500">*</span>
                    </span>
                    {field.type === "select" ? (
                      <select
                        value={categorySpecs[field.key] || ""}
                        onChange={(e) =>
                          setCategorySpecs((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2.5 rounded-md border border-[#D7D9DB] bg-white focus:outline-none focus:border-[#008F6F]"
                      >
                        <option value="">{field.placeholder}</option>
                        {field.options?.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={field.type === "number" ? "number" : "text"}
                        value={categorySpecs[field.key] || ""}
                        onChange={(e) =>
                          setCategorySpecs((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        placeholder={field.placeholder}
                        className="w-full px-3 py-2.5 rounded-md border border-[#D7D9DB] bg-white focus:outline-none focus:border-[#008F6F]"
                      />
                    )}
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4 text-xs">
            <h2 className="text-base font-bold text-[#141414]">
              Condition Grading &amp; Bill Proof
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {CONDITION_GRADES.map((g) => (
                <button
                  type="button"
                  key={g}
                  onClick={() => setConditionGrade(g)}
                  className={`py-2.5 rounded-md border font-bold transition ${
                    conditionGrade === g
                      ? "border-[#008F6F] bg-[#EAF8F4] text-[#00664F]"
                      : "border-[#D7D9DB] text-[#57585A]"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="space-y-1 block">
                <span className="font-bold text-[#2C2C2D]">Screen Condition</span>
                <select
                  value={screenCondition}
                  onChange={(e) => setScreenCondition(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-md border border-[#D7D9DB] bg-white"
                >
                  <option>Flawless</option>
                  <option>Minor micro-scratches</option>
                  <option>Visible scratch</option>
                  <option>Replaced / hairline crack</option>
                  <option>N/A (No screen)</option>
                </select>
              </label>
              <label className="space-y-1 block">
                <span className="font-bold text-[#2C2C2D]">Body / Frame</span>
                <select
                  value={bodyCondition}
                  onChange={(e) => setBodyCondition(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-md border border-[#D7D9DB] bg-white"
                >
                  <option>Zero dents or scratches</option>
                  <option>Light signs of use</option>
                  <option>Visible corner scuff</option>
                  <option>Minor dent disclosed</option>
                </select>
              </label>
            </div>

            {hasBatteryField && (
              <div className="p-4 rounded-lg bg-[#F5F6F8] space-y-2">
                <div className="flex justify-between font-bold text-[#2C2C2D]">
                  <span>Battery Health % *</span>
                  <span className="text-[#008F6F] tabular-nums">
                    {batteryHealth}%
                  </span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={100}
                  value={batteryHealth}
                  onChange={(e) => setBatteryHealth(Number(e.target.value))}
                  className="w-full"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <label className="flex items-center gap-2 p-3 rounded-lg border border-[#E5E7EB] cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={billAvailable}
                  onChange={(e) => setBillAvailable(e.target.checked)}
                />
                Original Bill
              </label>
              <label className="flex items-center gap-2 p-3 rounded-lg border border-[#E5E7EB] cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={boxAvailable}
                  onChange={(e) => setBoxAvailable(e.target.checked)}
                />
                Original Box
              </label>
              <label className="flex items-center gap-2 p-3 rounded-lg border border-[#E5E7EB] cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={warrantyActive}
                  onChange={(e) => setWarrantyActive(e.target.checked)}
                />
                Under Warranty
              </label>
            </div>

            {warrantyActive && (
              <input
                value={warrantyNote}
                onChange={(e) => setWarrantyNote(e.target.value)}
                placeholder="e.g. Under Warranty (6 mo left)"
                className="w-full px-3 py-2 rounded-md border border-[#D7D9DB]"
              />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="flex items-center gap-2 p-3 rounded-lg border border-[#E5E7EB] cursor-pointer">
                <input
                  type="checkbox"
                  checked={portsOk}
                  onChange={(e) => setPortsOk(e.target.checked)}
                />
                <span>All ports, sensors &amp; buttons tested OK</span>
              </label>
              <label className="flex items-center gap-2 p-3 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={previousRepairs}
                  onChange={(e) => setPreviousRepairs(e.target.checked)}
                />
                <span>Disclose previous repair / part swap</span>
              </label>
            </div>

            {previousRepairs && (
              <input
                value={defectsNote}
                onChange={(e) => setDefectsNote(e.target.value)}
                placeholder="Honest note (e.g. authorized battery replaced in 2025)"
                className="w-full px-3 py-2.5 rounded-md border border-amber-300 bg-amber-50/40"
              />
            )}

            <label className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-dashed border-[#008F6F]/50 bg-[#EAF8F4]/60 cursor-pointer hover:bg-[#EAF8F4] transition">
              <div className="flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-[#008F6F]" />
                <div>
                  <div className="font-bold text-[#00664F]">
                    {billUrl
                      ? "✓ Invoice uploaded!"
                      : "Attach Redacted Invoice Image (Optional)"}
                  </div>
                  <div className="text-[#57585A]">
                    JPG/PNG/WebP up to 5MB — blur your address first
                  </div>
                </div>
              </div>
              <span className="brand-btn px-3 py-1.5 rounded text-xs font-bold shrink-0">
                {uploading ? "Uploading..." : "Upload Bill"}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadFile(f, "bill");
                }}
              />
            </label>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-[#141414]">
              Realistic Pricing Suggestion
            </h2>

            {priceHint && (
              <div className="rounded-xl bg-[#EAF8F4] border border-[#008F6F]/25 p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#00664F] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" />
                      Suggested Delhi NCR Price Range
                    </div>
                    <div className="text-xs text-[#2C2C2D] mt-0.5">
                      {priceHint.matchedModel
                        ? `Matched model benchmark: ${priceHint.matchedModel}`
                        : "Category depreciation estimate"}
                      {priceHint.source === "MARKET_COMPS"
                        ? " + live NCR comparable listings"
                        : ""}
                    </div>
                  </div>
                  <div className="text-xl font-extrabold text-[#00664F] tabular-nums">
                    {formatINR(priceHint.low)} – {formatINR(priceHint.high)}
                  </div>
                </div>

                {/* Transparent adjustment breakdown */}
                <div className="flex flex-wrap gap-1.5 text-xs">
                  {priceHint.breakdown.map((b) => (
                    <span
                      key={b.label}
                      className={`px-2 py-0.5 rounded font-semibold ${
                        b.deltaPct >= 0
                          ? "bg-white text-[#00664F]"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {b.label}: {b.deltaPct >= 0 ? "+" : ""}
                      {b.deltaPct}%
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setPriceInr(priceHint.mid)}
                  className="brand-btn px-4 py-1.5 rounded-md text-xs font-bold"
                >
                  Use Suggested Fair Price ({formatINR(priceHint.mid)})
                </button>
              </div>
            )}

            <label className="space-y-1.5 block text-xs">
              <span className="font-bold text-[#2C2C2D]">Your Asking Price (₹)</span>
              <input
                type="number"
                value={priceInr}
                onChange={(e) => setPriceInr(Number(e.target.value))}
                className="w-full px-4 py-3 rounded-md border border-[#D7D9DB] text-2xl font-extrabold tabular-nums focus:outline-none focus:border-[#008F6F]"
              />
            </label>

            {priceHint?.verdict && priceHint.verdictMessage && (
              <div
                className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                  priceHint.verdict === "FAIR"
                    ? "bg-[#EAF8F4] border-[#008F6F]/25 text-[#00664F]"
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
                <span>
                  <strong>{priceHint.verdict.replace("_", " ")}:</strong>{" "}
                  {priceHint.verdictMessage}
                </span>
              </div>
            )}

            <label className="flex items-center gap-2 p-3 rounded-lg border border-[#E5E7EB] text-xs cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={negotiable}
                onChange={(e) => setNegotiable(e.target.checked)}
              />
              <span>Open to structured buyer offers (Negotiable)</span>
            </label>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5 text-xs">
            <h2 className="text-base font-bold text-[#141414]">
              Photos, Safe Meetup &amp; End-User Declaration
            </h2>

            <div className="space-y-2.5">
              <label className="w-full h-36 rounded-xl border-2 border-dashed border-[#D7D9DB] hover:border-[#008F6F] bg-[#FAFAFB] flex flex-col items-center justify-center gap-2 cursor-pointer transition">
                <Upload className="w-6 h-6 text-[#008F6F]" />
                <div className="font-bold text-[#141414]">
                  {uploading
                    ? "Uploading photo..."
                    : "Click to upload gadget photos (JPG / PNG / WebP)"}
                </div>
                <div className="text-[#73767C]">
                  Front ON · Back &amp; edges · Battery % screenshot ({photos.length}/6)
                </div>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadFile(f, "photo");
                  }}
                />
              </label>

              {photos.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {photos.map((url, idx) => (
                    <div
                      key={url + idx}
                      className="relative aspect-square rounded-lg overflow-hidden border border-[#E5E7EB]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`Upload ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPhotos((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="absolute top-1 right-1 p-1 rounded-full bg-black/70 text-white"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="space-y-1 block">
                <span className="font-bold text-[#2C2C2D]">NCR City / Zone</span>
                <select
                  value={city}
                  onChange={(e) => {
                    const nextCity = e.target.value;
                    setCity(nextCity);
                    setMeetupZone(MEETUP_ZONES[nextCity]?.[0] || "");
                  }}
                  className="w-full px-3 py-2.5 rounded-md border border-[#D7D9DB] bg-white"
                >
                  {NCR_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 block">
                <span className="font-bold text-[#2C2C2D]">Locality / Sector *</span>
                <input
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="e.g. DLF Phase 3, Sector 62, GK-2"
                  className="w-full px-3 py-2.5 rounded-md border border-[#D7D9DB]"
                />
              </label>
              <label className="space-y-1 block sm:col-span-2">
                <span className="font-bold text-[#2C2C2D] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#008F6F]" />
                  Recommended Public Meetup Spot (Metro / Mall)
                </span>
                <select
                  value={meetupZone}
                  onChange={(e) => setMeetupZone(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-md border border-[#D7D9DB] bg-white"
                >
                  {(MEETUP_ZONES[city] || []).map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 block sm:col-span-2">
                <span className="font-bold text-[#2C2C2D]">
                  Description (no phone numbers, links, or dealer terms) *
                </span>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share honest usage history, included accessories & reason for selling..."
                  className="w-full px-3 py-2.5 rounded-md border border-[#D7D9DB]"
                />
              </label>
            </div>

            {/* Mandatory End-User Declaration */}
            <label className="flex items-start gap-2.5 p-4 rounded-xl border border-[#008F6F]/40 bg-[#EAF8F4]/70 cursor-pointer text-[#00664F]">
              <input
                type="checkbox"
                checked={endUserDeclared}
                onChange={(e) => setEndUserDeclared(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                <strong>End-User Declaration (Mandatory):</strong> I confirm I am an
                individual owner selling my personal device —{" "}
                <strong>not a dealer, shop, reseller, or broker</strong>. I understand
                spam or commercial listings are blocked automatically.
              </span>
            </label>

            {photos.length === 0 && (
              <div className="p-3 rounded-lg bg-[#F5F6F8] text-[#57585A] flex items-center gap-2">
                <Camera className="w-4 h-4 shrink-0" />
                <span>Real photos help genuine buyers decide faster.</span>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <div className="pt-4 border-t border-[#F0F1F1] flex items-center justify-between">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => {
              setError("");
              setStep((s) => Math.max(1, s - 1));
            }}
            className="px-4 py-2 rounded-md border border-[#D7D9DB] text-xs font-semibold text-[#57585A] disabled:opacity-40"
          >
            ← Back
          </button>

          {step === 1 ? (
            <button
              type="button"
              onClick={handleNextFromStep1}
              className="brand-btn px-5 py-2.5 rounded-md text-xs font-bold"
            >
              Next: Condition →
            </button>
          ) : step < 4 ? (
            <button
              type="button"
              onClick={() => {
                setError("");
                setStep((s) => Math.min(4, s + 1));
              }}
              className="brand-btn px-5 py-2.5 rounded-md text-xs font-bold"
            >
              Next step →
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting || uploading}
              onClick={handlePublish}
              className="brand-btn px-6 py-2.5 rounded-md text-xs font-bold flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? "Running Trust Checks..." : "Submit for Approval"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
