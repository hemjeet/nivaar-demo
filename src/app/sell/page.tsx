"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  FileText,
  LocateFixed,
  MailCheck,
  MapPin,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import {
  CATEGORIES,
  CATEGORY_LABEL_MAP,
  CONDITION_GRADES,
  INDIA_CITIES,
  formatINR,
  getMeetupZonesForCity,
  normalizeDetectedCity,
} from "@/lib/constants";
import {
  getSpecFieldsForCategory,
  getSpecLabel,
  validateCategorySpecs,
} from "@/lib/categorySpecs";
import { getCategoryFormMeta } from "@/lib/categoryFormMeta";
import type { RealisticPriceSuggestion } from "@/lib/pricing";
import { useApp } from "@/components/AppProvider";

const STEPS = [
  "Category",
  "Product info",
  "Specs",
  "Condition",
  "Photos & bill",
  "Price",
  "Preview",
] as const;

export default function SellPage() {
  const router = useRouter();
  const { user, authLoading, openAuthModal, showToast } = useApp();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState<"photo" | "bill" | null>(null);
  const [error, setError] = useState("");

  // Stage 1 — Category & exact item type
  const [category, setCategory] = useState<string>("phones");
  const [subType, setSubType] = useState<string>("Smartphone");

  // Stage 2 — Product Information (starts clean/dynamic per category!)
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [storage, setStorage] = useState("");
  const [ram, setRam] = useState("");
  const [purchaseYear, setPurchaseYear] = useState(2024);
  const [imeiMasked, setImeiMasked] = useState("");

  // Stage 3 — Mandatory Category Specifications
  const [categorySpecs, setCategorySpecs] = useState<Record<string, string>>({});

  // Stage 4 — Condition & Repair History (no misleading pre-filled optimistic defaults!)
  const [conditionGrade, setConditionGrade] = useState<string>("");
  const [screenCondition, setScreenCondition] = useState("");
  const [bodyCondition, setBodyCondition] = useState("");
  const [batteryHealth, setBatteryHealth] = useState<string>("");
  const [portsOk, setPortsOk] = useState(false);
  const [previousRepairs, setPreviousRepairs] = useState(false);
  const [defectsNote, setDefectsNote] = useState("");
  const [boxAvailable, setBoxAvailable] = useState(false);
  const [warrantyActive, setWarrantyActive] = useState(false);
  const [warrantyNote, setWarrantyNote] = useState("");

  // Stage 5 — Images & Supporting Documents
  const [photos, setPhotos] = useState<string[]>([]);
  const [billAvailable, setBillAvailable] = useState(false);
  const [billUrl, setBillUrl] = useState<string | null>(null);

  // Stage 6 — Price (starts blank so seller enters real price or clicks midpoint!)
  const [priceInr, setPriceInr] = useState<string>("");
  const [negotiable, setNegotiable] = useState(true);
  const [priceHint, setPriceHint] = useState<RealisticPriceSuggestion | null>(null);

  // Stage 7 — Preview, Meetup & Declaration (supports any Indian city!)
  const [city, setCity] = useState<string>("Delhi");
  const [customCityMode, setCustomCityMode] = useState(false);
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [locality, setLocality] = useState("");
  const [meetupZone, setMeetupZone] = useState("");
  const [description, setDescription] = useState("");
  const [endUserDeclared, setEndUserDeclared] = useState(false);

  const meta = getCategoryFormMeta(category);
  const hasScreenField =
    meta.hasScreen && !(meta.noScreenSubTypes || []).includes(subType);
  const hasBatteryField = meta.hasBattery;
  const specDefs = getSpecFieldsForCategory(category);
  const specValidation = validateCategorySpecs(category, categorySpecs);
  const completedSpecCount = specDefs.length - specValidation.missing.length;

  const handleCategoryChange = (next: string) => {
    const nextMeta = getCategoryFormMeta(next);
    const defaultSub = nextMeta.subTypes[0] || "";
    setCategory(next);
    setSubType(defaultSub);
    // Clear previous category fields so Apple / 256GB never leak into a Keyboard or Fridge!
    setBrand("");
    setModel("");
    setStorage("");
    setRam("");
    setImeiMasked("");
    setPriceInr("");
    setConditionGrade("");
    setBatteryHealth("");
    setBodyCondition("");
    const initialSpecs: Record<string, string> = {};
    if (nextMeta.subTypeSpecKey && defaultSub) {
      initialSpecs[nextMeta.subTypeSpecKey] = defaultSub;
    }
    setCategorySpecs(initialSpecs);
    const nextHasScreen =
      nextMeta.hasScreen && !(nextMeta.noScreenSubTypes || []).includes(defaultSub);
    setScreenCondition(nextHasScreen ? "" : "N/A (No screen)");
  };

  const handleSubTypeChange = (nextSub: string) => {
    setSubType(nextSub);
    if (meta.subTypeSpecKey) {
      setCategorySpecs((prev) => ({
        ...prev,
        [meta.subTypeSpecKey as string]: nextSub,
      }));
    }
    const nextHasScreen =
      meta.hasScreen && !(meta.noScreenSubTypes || []).includes(nextSub);
    setScreenCondition(nextHasScreen ? "" : "N/A (No screen)");
  };

  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        const sp = new URLSearchParams({
          category,
          brand,
          model,
          purchaseYear: String(purchaseYear),
          conditionGrade: conditionGrade || "Good",
          billAvailable: String(billAvailable),
          warrantyActive: String(warrantyActive),
          previousRepairs: String(previousRepairs),
          askingPrice: String(Number(priceInr) || 0),
        });
        if (hasBatteryField && batteryHealth.trim()) {
          sp.set("batteryHealth", batteryHealth.trim());
        }
        const res = await fetch(`/api/pricing/suggest?${sp.toString()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          setPriceHint(data.suggestion);
        }
      } catch {
        // Non-blocking price hint
      }
    }, 260);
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
      openAuthModal("login");
      showToast("Log in to upload files");
      return;
    }
    setUploading(target);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", target);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed. Check file type (JPG/PNG/WebP) and size (max 5 MB).");
        return;
      }
      if (target === "bill") {
        setBillUrl(data.url);
        setBillAvailable(true);
        showToast("Redacted invoice attached privately");
      } else {
        setPhotos((prev) => [...prev, data.url].slice(0, 6));
        showToast("Photo uploaded");
      }
    } catch {
      setError("Network error while uploading file. Please retry.");
    } finally {
      setUploading(null);
    }
  };

  const validateStep = (n: number): string | null => {
    if (n === 2) {
      if (!brand.trim() || !model.trim() || !storage.trim()) {
        return `Brand, Model, and ${meta.primaryLabel} are required.`;
      }
    }
    if (n === 3 && !specValidation.ok) {
      return `Please complete mandatory ${CATEGORY_LABEL_MAP[category]} fields: ${specValidation.missing.join(", ")}`;
    }
    if (n === 4) {
      if (!conditionGrade) return "Please select the overall condition grade.";
      if (hasScreenField && !screenCondition) return "Please select the screen condition.";
      if (!bodyCondition) return "Please select the exterior / body condition.";
      if (hasBatteryField && batteryHealth.trim()) {
        const bh = Number(batteryHealth);
        if (Number.isNaN(bh) || bh < 50 || bh > 100) {
          return "Battery health % must be between 50 and 100.";
        }
      }
      if (warrantyActive && !warrantyNote.trim()) {
        return "Please enter remaining warranty details.";
      }
      if (previousRepairs && !defectsNote.trim()) {
        return "Please briefly describe the disclosed repair or replaced part.";
      }
    }
    if (n === 6) {
      const p = Number(priceInr);
      if (!priceInr.trim() || Number.isNaN(p) || p < 500) {
        return "Please enter a realistic asking price of at least ₹500.";
      }
    }
    return null;
  };

  const handleJumpStep = (target: number) => {
    if (target <= step) {
      setError("");
      setStep(target);
      return;
    }
    // Prevent bypassing mandatory steps via the top step pills!
    for (let s = 1; s < target; s++) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setError(`Complete Step ${s} first: ${err}`);
        return;
      }
    }
    setError("");
    setStep(target);
  };

  const goNext = () => {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setStep((s) => Math.min(STEPS.length, s + 1));
  };

  const handlePublish = async () => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    if (!user.emailVerified) {
      router.push("/verify");
      return;
    }
    for (const s of [2, 3, 4, 6]) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setError(err);
        return;
      }
    }
    if (!locality.trim()) {
      setError("Please enter your approximate locality or sector.");
      return;
    }
    if (description.trim().length < 15) {
      setError("Please add an honest description (at least 15 characters).");
      return;
    }
    if (!endUserDeclared) {
      setError("Please confirm you are an individual owner — not a dealer or broker.");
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
          description: description.trim(),
          storage,
          ram,
          purchaseYear,
          categorySpecs,
          priceInr: Number(priceInr),
          negotiable,
          conditionGrade,
          batteryHealth:
            hasBatteryField && batteryHealth.trim()
              ? Number(batteryHealth)
              : null,
          billAvailable,
          billUrl,
          boxAvailable,
          warrantyActive,
          warrantyNote: warrantyActive ? warrantyNote : "Expired",
          imeiMasked: imeiMasked.trim()
            ? `••••${imeiMasked.replace(/\s|-/g, "").slice(-4)}`
            : "",
          imeiChecked: false,
          screenCondition: hasScreenField ? screenCondition : "N/A (No screen)",
          bodyCondition,
          portsOk,
          previousRepairs,
          defectsNote:
            defectsNote.trim() ||
            (previousRepairs ? "Previous repair disclosed" : "None disclosed"),
          endUserDeclared: true,
          city,
          locality: locality.trim(),
          meetupZone: meetupZone.trim(),
          photos,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not publish listing. Please review your details.");
        return;
      }
      if (data.heldForReview) {
        showToast("Submitted for moderation review before going live");
        router.push("/dashboard");
      } else {
        showToast("Listing published live!");
        router.push(`/listings/${data.listing.id}`);
      }
    } catch {
      setError("Network error while submitting listing. Your entries are saved — please retry.");
    } finally {
      setSubmitting(false);
    }
  };

  const progressPct = Math.round((step / STEPS.length) * 100);
  const computedTitle = `${brand.trim()} ${model.trim()} ${storage.trim()}`.trim();

  return (
    <div className="max-w-[880px] mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-[26px] sm:text-[30px] font-extrabold text-[#172522] tracking-tight">
            Sell Your Gadget
          </h1>
          <p className="text-[14px] text-[#53615D] mt-0.5">
            Individual owners only · No listing fees · Max 3 active posts per account.
          </p>
        </div>
        {user?.emailVerified && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold brand-pill">
            <MailCheck className="w-4 h-4" />
            Email Verified
          </span>
        )}
      </div>

      {/* Hard Verification Gate — do not render listing wizard until signed in & email-verified */}
      {authLoading ? (
        <div className="card-surface p-8 text-center text-[13px] text-[#53615D]">
          Checking account verification status...
        </div>
      ) : !user ? (
        <div className="card-surface p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#E9F1EE] text-[#124B43] flex items-center justify-center mx-auto">
            <MailCheck className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-heading text-xl font-bold text-[#172522]">
              Sign in &amp; verify your email to sell
            </h2>
            <p className="text-[13px] text-[#53615D] max-w-md mx-auto leading-relaxed">
              Only email-verified individual owners can post listings on Nivaar. Log in
              or create an account to get started.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              className="brand-btn px-5 py-2.5 rounded-[10px] text-[14px]"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => openAuthModal("register")}
              className="brand-outline px-5 py-2.5 rounded-[10px] text-[14px]"
            >
              Register
            </button>
          </div>
        </div>
      ) : !user.emailVerified ? (
        <div className="card-surface p-8 text-center space-y-4 border-amber-200 bg-amber-50/40">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
            <MailCheck className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-heading text-xl font-bold text-[#172522]">
              Verify your email before posting
            </h2>
            <p className="text-[13px] text-[#4B5C57] max-w-md mx-auto leading-relaxed">
              Your account (<strong>{user.email || user.username}</strong>) is not
              email-verified yet. Complete a quick 6-digit email OTP check to unlock
              listing creation and protect Nivaar from spam.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5 pt-1">
            <Link
              href="/verify"
              className="brand-btn px-6 py-2.5 rounded-[10px] text-[14px]"
            >
              Verify Email Now →
            </Link>
            <Link
              href="/"
              className="brand-outline px-5 py-2.5 rounded-[10px] text-[14px]"
            >
              Back to Marketplace
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* 7-Stage Progress Bar */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-[13px]">
          <span className="font-semibold text-[#172522]">
            Step {step} of {STEPS.length}: {STEPS[step - 1]}
          </span>
          <span className="text-[#53615D] tabular-nums">{progressPct}%</span>
        </div>
        <div className="h-2 rounded-full bg-[#E3E7DF] overflow-hidden">
          <div
            className="h-full bg-[#124B43] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
          {STEPS.map((label, idx) => {
            const n = idx + 1;
            const active = n === step;
            const done = n < step;
            return (
              <button
                key={label}
                type="button"
                onClick={() => handleJumpStep(n)}
                className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition ${
                  active
                    ? "bg-[#124B43] text-white font-semibold"
                    : done
                      ? "bg-[#E9F1EE] text-[#124B43]"
                      : "bg-white border border-[#E3E7DF] text-[#53615D] hover:border-[#124B43]"
                }`}
              >
                {n}. {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Stage Card */}
      <div className="card-surface p-5 sm:p-7 space-y-5">
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h2 className="font-heading text-[20px] font-bold text-[#172522]">
                1. Choose a category
              </h2>
              <p className="text-[13px] text-[#53615D] mt-0.5">
                Electronics only — each category requires its own transparent spec checklist.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {CATEGORIES.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => handleCategoryChange(c.id)}
                  className={`p-4 rounded-[12px] border text-left transition ${
                    category === c.id
                      ? "border-[#124B43] bg-[#E9F1EE] text-[#124B43]"
                      : "border-[#E3E7DF] bg-white text-[#172522] hover:border-[#124B43]"
                  }`}
                >
                  <div className="font-heading font-bold text-[15px]">{c.shortLabel}</div>
                  <div className="text-[12px] text-[#53615D] mt-0.5">
                    {c.id === "desktops"
                      ? "Desktops, keyboards, mice, routers, printers, UPS & docks"
                      : c.id === "audio"
                        ? "Headphones, earbuds, smartwatches & speakers"
                        : c.id === "appliances"
                          ? "TVs, fridges, washing machines, ACs, microwaves & purifiers"
                          : c.label}
                  </div>
                </button>
              ))}
            </div>

            {/* Dynamic Sub-Type Dropdown for the Selected Category */}
            <div className="pt-2">
              <label className="block space-y-1.5 text-[13px] max-w-md">
                <span className="font-semibold text-[#172522]">
                  What exactly are you selling?{" "}
                  <span className="text-rose-600">*</span>
                </span>
                <select
                  value={subType}
                  onChange={(e) => handleSubTypeChange(e.target.value)}
                  className="input-field font-medium"
                >
                  {meta.subTypes.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                <span className="text-[12px] text-[#53615D]">
                  Form fields in the next steps automatically adapt for{" "}
                  <strong className="text-[#124B43]">{subType}</strong>.
                </span>
              </label>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h2 className="font-heading text-[20px] font-bold text-[#172522]">
                2. Product information
              </h2>
              <p className="text-[13px] text-[#53615D] mt-0.5">
                Tailored for <strong className="text-[#124B43]">{subType}</strong> · Fields marked{" "}
                <span className="text-rose-600">*</span> are required.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
              <label className="space-y-1.5 block">
                <span className="font-semibold text-[#172522]">
                  Brand <span className="text-rose-600">*</span>
                </span>
                <input
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder={meta.brandPlaceholder}
                  className="input-field"
                />
              </label>
              <label className="space-y-1.5 block">
                <span className="font-semibold text-[#172522]">
                  Model <span className="text-rose-600">*</span>
                </span>
                <input
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder={meta.modelPlaceholder}
                  className="input-field"
                />
              </label>
              <label className="space-y-1.5 block">
                <span className="font-semibold text-[#172522]">
                  {meta.primaryLabel} <span className="text-rose-600">*</span>
                </span>
                <input
                  value={storage}
                  onChange={(e) => setStorage(e.target.value)}
                  placeholder={meta.primaryPlaceholder}
                  className="input-field"
                />
              </label>
              <label className="space-y-1.5 block">
                <span className="font-semibold text-[#172522]">{meta.variantLabel}</span>
                <input
                  value={ram}
                  onChange={(e) => setRam(e.target.value)}
                  placeholder={meta.variantPlaceholder}
                  className="input-field"
                />
              </label>
              <label className="space-y-1.5 block">
                <span className="font-semibold text-[#172522]">
                  Purchase Year <span className="text-rose-600">*</span>
                </span>
                <select
                  value={purchaseYear}
                  onChange={(e) => setPurchaseYear(Number(e.target.value))}
                  className="input-field"
                >
                  {[2026, 2025, 2024, 2023, 2022, 2021, 2020].map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5 block">
                <span className="font-semibold text-[#172522]">{meta.serialLabel}</span>
                <input
                  value={imeiMasked}
                  onChange={(e) => setImeiMasked(e.target.value)}
                  placeholder="e.g. 4921 (always masked publicly)"
                  className="input-field font-mono"
                />
              </label>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-[20px] font-bold text-[#172522]">
                  3. Mandatory specifications
                </h2>
                <p className="text-[13px] text-[#53615D] mt-0.5">
                  Required for {CATEGORY_LABEL_MAP[category]} (marked seller-provided).
                </p>
              </div>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  specValidation.ok
                    ? "brand-pill"
                    : "bg-amber-50 text-amber-900 border border-amber-200"
                }`}
              >
                {completedSpecCount}/{specDefs.length} complete
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
              {specDefs.map((field) => (
                <label key={field.key} className="space-y-1.5 block">
                  <span className="font-semibold text-[#172522]">
                    {field.label} <span className="text-rose-600">*</span>
                  </span>
                  {field.type === "select" ? (
                    <select
                      value={categorySpecs[field.key] || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (field.key === meta.subTypeSpecKey && val) {
                          handleSubTypeChange(val);
                        } else {
                          setCategorySpecs((prev) => ({
                            ...prev,
                            [field.key]: val,
                          }));
                        }
                      }}
                      className="input-field"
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
                      onChange={(e) => {
                        const val = e.target.value;
                        if (field.key === meta.subTypeSpecKey && val) {
                          handleSubTypeChange(val);
                        } else {
                          setCategorySpecs((prev) => ({
                            ...prev,
                            [field.key]: val,
                          }));
                        }
                      }}
                      placeholder={field.placeholder}
                      className="input-field"
                    />
                  )}
                </label>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4 text-[13px]">
            <div>
              <h2 className="font-heading text-[20px] font-bold text-[#172522]">
                4. Condition &amp; repair history
              </h2>
              <p className="text-[13px] text-[#53615D] mt-0.5">
                Be honest — accurate disclosures prevent wasted meetups.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {CONDITION_GRADES.map((g) => (
                <button
                  type="button"
                  key={g}
                  onClick={() => setConditionGrade(g)}
                  className={`py-2.5 rounded-[10px] border font-semibold transition ${
                    conditionGrade === g
                      ? "border-[#124B43] bg-[#E9F1EE] text-[#124B43]"
                      : "border-[#CFD6CC] text-[#4B5C57] hover:border-[#124B43]"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            <div className={`grid grid-cols-1 ${hasScreenField ? "sm:grid-cols-2" : ""} gap-4`}>
              {hasScreenField && (
                <label className="space-y-1.5 block">
                  <span className="font-semibold text-[#172522]">Screen Condition</span>
                  <select
                    value={screenCondition}
                    onChange={(e) => setScreenCondition(e.target.value)}
                    className="input-field"
                  >
                    <option value="">Select screen condition</option>
                    <option>Flawless</option>
                    <option>Minor micro-scratches</option>
                    <option>Visible scratch</option>
                    <option>Replaced / hairline crack</option>
                    <option>N/A (No screen)</option>
                  </select>
                </label>
              )}
              <label className="space-y-1.5 block">
                <span className="font-semibold text-[#172522]">Body / Exterior Condition</span>
                <select
                  value={bodyCondition}
                  onChange={(e) => setBodyCondition(e.target.value)}
                  className="input-field"
                >
                  <option value="">Select exterior condition</option>
                  <option>Zero dents or scratches</option>
                  <option>Light signs of use</option>
                  <option>Visible corner scuff</option>
                  <option>Minor dent disclosed</option>
                </select>
              </label>
            </div>

            {hasBatteryField && (
              <label className="block p-4 rounded-[12px] bg-[#F7F8F4] border border-[#E3E7DF] space-y-1.5">
                <div className="flex justify-between font-semibold text-[#172522]">
                  <span>Battery Health % (optional, seller-reported)</span>
                  <span className="text-[#124B43] tabular-nums">
                    {batteryHealth.trim() ? `${batteryHealth}%` : "Not specified"}
                  </span>
                </div>
                <input
                  type="number"
                  min={50}
                  max={100}
                  value={batteryHealth}
                  onChange={(e) => setBatteryHealth(e.target.value)}
                  placeholder="Enter 50–100 if known (leave blank if N/A)"
                  className="input-field tabular-nums"
                />
              </label>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="flex items-center gap-2.5 p-3 rounded-[10px] border border-[#E3E7DF] cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={boxAvailable}
                  onChange={(e) => setBoxAvailable(e.target.checked)}
                />
                Original box included
              </label>
              <label className="flex items-center gap-2.5 p-3 rounded-[10px] border border-[#E3E7DF] cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={warrantyActive}
                  onChange={(e) => setWarrantyActive(e.target.checked)}
                />
                Under brand warranty
              </label>
            </div>

            {warrantyActive && (
              <input
                value={warrantyNote}
                onChange={(e) => setWarrantyNote(e.target.value)}
                placeholder="e.g. Under Warranty (6 mo left)"
                className="input-field"
              />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="flex items-center gap-2.5 p-3 rounded-[10px] border border-[#E3E7DF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={portsOk}
                  onChange={(e) => setPortsOk(e.target.checked)}
                />
                <span>{meta.functionalCheckLabel}</span>
              </label>
              <label className="flex items-center gap-2.5 p-3 rounded-[10px] border border-amber-300 bg-amber-50 text-amber-900 cursor-pointer font-medium">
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
                placeholder="e.g. switch replaced, service done in 2025, authorized repair..."
                className="input-field border-amber-300 bg-amber-50/40"
              />
            )}
          </div>
        )}

        {step === 5 && (
          <div className="space-y-5 text-[13px]">
            <div>
              <h2 className="font-heading text-[20px] font-bold text-[#172522]">
                5. Images &amp; supporting documents
              </h2>
              <p className="text-[13px] text-[#53615D] mt-0.5">
                Clear photos help serious buyers verify condition before meeting.
              </p>
            </div>

            <label className="w-full h-36 rounded-[12px] border-2 border-dashed border-[#CFD6CC] hover:border-[#124B43] bg-[#F7F8F4] flex flex-col items-center justify-center gap-1.5 cursor-pointer transition text-center px-4">
              <Upload className="w-6 h-6 text-[#124B43]" />
              <div className="font-semibold text-[#172522]">
                {uploading === "photo"
                  ? "Uploading photo..."
                  : "Upload product photos (JPG / PNG / WebP)"}
              </div>
              <div className="text-[#53615D] text-xs">
                {meta.photoHint} ({photos.length}/6, max 5 MB each)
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
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {photos.map((url, idx) => (
                  <div
                    key={url + idx}
                    className="relative aspect-square rounded-[10px] overflow-hidden border border-[#E3E7DF]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`Uploaded product photo ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Remove photo ${idx + 1}`}
                      onClick={() =>
                        setPhotos((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute top-1 right-1 p-1 rounded-full bg-[#172522]/80 text-white hover:bg-rose-600"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <label className="flex items-center gap-2.5 p-3 rounded-[10px] border border-[#E3E7DF] cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={billAvailable}
                onChange={(e) => setBillAvailable(e.target.checked)}
              />
              Original purchase invoice available to show at meetup
            </label>

            <label className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-[12px] border border-dashed border-[#124B43]/40 bg-[#E9F1EE]/60 cursor-pointer hover:bg-[#E9F1EE] transition">
              <div className="flex items-start gap-2.5">
                <FileText className="w-5 h-5 text-[#124B43] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#124B43]">
                    {billUrl
                      ? "✓ Redacted invoice stored privately"
                      : "Upload Redacted Invoice (Optional)"}
                  </div>
                  <div className="text-[12px] text-[#4B5C57]">
                    Blur your address, phone &amp; payment details first. Stored in a private vault — never shown publicly.
                  </div>
                </div>
              </div>
              <span className="brand-btn px-3.5 py-2 rounded-[8px] text-xs shrink-0 text-center">
                {uploading === "bill" ? "Uploading..." : "Attach Bill"}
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

        {step === 6 && (
          <div className="space-y-4">
            <div>
              <h2 className="font-heading text-[20px] font-bold text-[#172522]">
                6. Set your asking price
              </h2>
              <p className="text-[13px] text-[#53615D] mt-0.5">
                Transparent estimates help you price competitively.
              </p>
            </div>

            {priceHint && (
              <div className="rounded-[12px] bg-[#E9F1EE] border border-[#124B43]/15 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-[13px] font-semibold text-[#124B43] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" />
                      Estimated Price Range (Guide Only)
                    </div>
                    <div className="text-[12px] text-[#4B5C57] mt-0.5">
                      {priceHint.matchedModel
                        ? `Based on curated benchmark: ${priceHint.matchedModel}`
                        : "Based on category depreciation estimate"}
                      {priceHint.source === "MARKET_COMPS"
                        ? " + active local listings"
                        : " (limited market data)"}
                    </div>
                  </div>
                  <div className="price-text text-xl font-extrabold text-[#124B43] tabular-nums">
                    {formatINR(priceHint.low)} – {formatINR(priceHint.high)}
                  </div>
                </div>

                {priceHint.breakdown.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 text-[12px]">
                    {priceHint.breakdown.map((b) => (
                      <span
                        key={b.label}
                        className={`px-2 py-0.5 rounded-full font-medium ${
                          b.deltaPct >= 0
                            ? "bg-white text-[#124B43]"
                            : "bg-amber-50 text-amber-900"
                        }`}
                      >
                        {b.label}: {b.deltaPct >= 0 ? "+" : ""}
                        {b.deltaPct}%
                      </span>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setPriceInr(String(priceHint.mid))}
                  className="brand-btn px-3.5 py-1.5 rounded-[8px] text-[12px]"
                >
                  Use midpoint ({formatINR(priceHint.mid)})
                </button>
              </div>
            )}

            <label className="space-y-1.5 block text-[13px]">
              <span className="font-semibold text-[#172522]">
                Your Asking Price (₹) <span className="text-rose-600">*</span>
              </span>
              <input
                type="number"
                min={500}
                value={priceInr}
                onChange={(e) => setPriceInr(e.target.value)}
                placeholder="Enter asking price in ₹ (min 500)"
                className="input-field price-text text-2xl font-extrabold tabular-nums py-3"
              />
            </label>

            {priceHint?.verdict && priceHint.verdictMessage && (
              <div
                className={`p-3 rounded-[10px] border text-[13px] flex items-start gap-2 ${
                  priceHint.verdict === "FAIR"
                    ? "bg-[#E9F1EE] border-[#124B43]/20 text-[#124B43]"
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
                <span>{priceHint.verdictMessage}</span>
              </div>
            )}

            <label className="flex items-center gap-2.5 p-3 rounded-[10px] border border-[#E3E7DF] text-[13px] cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={negotiable}
                onChange={(e) => setNegotiable(e.target.checked)}
              />
              Open to structured offers from verified buyers
            </label>
          </div>
        )}

        {step === 7 && (
          <div className="space-y-5 text-[13px]">
            <div>
              <h2 className="font-heading text-[20px] font-bold text-[#172522]">
                7. Preview &amp; submission
              </h2>
              <p className="text-[13px] text-[#53615D] mt-0.5">
                Confirm your meetup location, description, and summary before posting.
              </p>
            </div>

            {/* Summary Preview Card */}
            <div className="rounded-[12px] bg-[#F7F8F4] border border-[#E3E7DF] p-4 flex flex-col sm:flex-row gap-4">
              <div className="w-full sm:w-28 h-28 rounded-[10px] bg-[#EFF2EB] overflow-hidden shrink-0 flex items-center justify-center">
                {photos[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photos[0]}
                    alt="Listing preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Camera className="w-6 h-6 text-[#667570]" />
                )}
              </div>
              <div className="space-y-1 min-w-0 flex-1">
                <div className="font-heading text-[17px] font-bold text-[#172522] truncate">
                  {computedTitle || "Your Gadget Title"}
                </div>
                <div className="price-text text-[20px] font-extrabold text-[#124B43] tabular-nums">
                  {formatINR(Number(priceInr) || 0)}
                </div>
                <div className="text-[#4B5C57]">
                  {conditionGrade} · {purchaseYear} ·{" "}
                  {billAvailable ? "Invoice declared" : "No bill"} ·{" "}
                  {boxAvailable ? "Box included" : "No box"}
                </div>
                <div className="text-[12px] text-[#53615D] flex flex-wrap gap-x-3 gap-y-0.5 pt-1">
                  {Object.entries(categorySpecs).map(([k, v]) => (
                    <span key={k}>
                      <strong>{getSpecLabel(category, k)}:</strong> {v}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 block">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#172522]">
                    City <span className="text-rose-600">*</span>
                  </span>
                  <button
                    type="button"
                    disabled={detectingLoc}
                    onClick={async () => {
                      setDetectingLoc(true);
                      try {
                        let resolvedCity = "";
                        let resolvedLocality = "";
                        if (typeof navigator !== "undefined" && navigator.geolocation) {
                          const coords = await new Promise<GeolocationCoordinates | null>((resolve) => {
                            navigator.geolocation.getCurrentPosition(
                              (pos) => resolve(pos.coords),
                              () => resolve(null),
                              { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
                            );
                          });
                          if (coords) {
                            const r = await fetch(
                              `/api/location/detect?lat=${coords.latitude}&lon=${coords.longitude}`,
                              { cache: "no-store" }
                            );
                            if (r.ok) {
                              const d = await r.json();
                              resolvedCity = d.city || "";
                              resolvedLocality = d.locality || "";
                            }
                          }
                        }
                        if (!resolvedCity) {
                          const r = await fetch("/api/location/detect", { cache: "no-store" });
                          if (r.ok) {
                            const d = await r.json();
                            resolvedCity = d.city || "";
                          }
                        }
                        if (resolvedCity) {
                          const norm = normalizeDetectedCity(resolvedCity);
                          const isListed = INDIA_CITIES.some((c) => c === norm);
                          setCustomCityMode(!isListed);
                          setCity(norm);
                          setMeetupZone("");
                          if (resolvedLocality) setLocality(resolvedLocality);
                          showToast(
                            resolvedLocality
                              ? `Detected: ${resolvedLocality}, ${norm}`
                              : `Detected city: ${norm}`
                          );
                        } else {
                          showToast("Couldn't detect city — select or type it below.");
                        }
                      } catch {
                        showToast("Location check failed — enter city manually.");
                      } finally {
                        setDetectingLoc(false);
                      }
                    }}
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#124B43] hover:underline"
                  >
                    <LocateFixed className="w-3.5 h-3.5" />
                    {detectingLoc ? "Detecting..." : "Use my location"}
                  </button>
                </div>
                {customCityMode ? (
                  <div className="flex gap-1.5">
                    <input
                      value={city}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCity(val);
                        setMeetupZone("");
                      }}
                      placeholder="Enter your city"
                      className="input-field"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setCustomCityMode(false);
                        setCity("Delhi");
                        setMeetupZone("");
                      }}
                      className="px-2.5 rounded-[10px] border border-[#CFD6CC] text-[12px] text-[#53615D] shrink-0"
                    >
                      List
                    </button>
                  </div>
                ) : (
                  <select
                    value={INDIA_CITIES.some((c) => c === city) ? city : "__other__"}
                    onChange={(e) => {
                      if (e.target.value === "__other__") {
                        setCustomCityMode(true);
                        setCity("");
                        setMeetupZone("");
                      } else {
                        const nextCity = e.target.value;
                        setCity(nextCity);
                        setMeetupZone("");
                      }
                    }}
                    className="input-field"
                  >
                    {INDIA_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    <option value="__other__">Other Indian city...</option>
                  </select>
                )}
              </div>
              <label className="space-y-1.5 block">
                <span className="font-semibold text-[#172522]">
                  Exact Area / Sector / Locality <span className="text-rose-600">*</span>
                </span>
                <input
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="e.g. Dwarka Sector 18, Indiranagar, Bandra West..."
                  className="input-field"
                />
              </label>
              <label className="space-y-1.5 block sm:col-span-2">
                <span className="font-semibold text-[#172522] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#124B43]" />
                  Preferred Public Meetup Zone{" "}
                  <span className="text-[12px] font-normal text-[#667570]">
                    (Optional)
                  </span>
                </span>
                <select
                  value={meetupZone}
                  onChange={(e) => setMeetupZone(e.target.value)}
                  className="input-field"
                >
                  <option value="">Skip — decide meetup spot in chat</option>
                  {getMeetupZonesForCity(city).map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5 block sm:col-span-2">
                <span className="font-semibold text-[#172522]">
                  Description (no phone numbers, links, or dealer terms){" "}
                  <span className="text-rose-600">*</span>
                </span>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share honest usage history, included accessories & reason for selling..."
                  className="input-field"
                />
                <span className="text-[12px] text-[#667570]">
                  {description.trim().length}/15 minimum characters
                </span>
              </label>
            </div>

            <label className="flex items-start gap-2.5 p-4 rounded-[12px] border border-[#124B43]/30 bg-[#E9F1EE]/70 cursor-pointer text-[#172522]">
              <input
                type="checkbox"
                checked={endUserDeclared}
                onChange={(e) => setEndUserDeclared(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                <strong>End-User Declaration:</strong> I confirm I am an individual
                owner selling my personal device — not a dealer, shop, reseller, or
                broker.
              </span>
            </label>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-[10px] bg-rose-50 border border-rose-200 text-[13px] font-medium text-rose-800">
            {error}
          </div>
        )}

        {/* Navigation Footer */}
        <div className="pt-4 border-t border-[#EFF2EB] flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => {
              setError("");
              setStep((s) => Math.max(1, s - 1));
            }}
            className="px-4 py-2.5 rounded-[10px] border border-[#CFD6CC] text-[13px] font-semibold text-[#4B5C57] hover:bg-[#F7F8F4] disabled:opacity-40"
          >
            ← Back
          </button>

          {step < STEPS.length ? (
            <button
              type="button"
              onClick={goNext}
              className="brand-btn px-6 py-2.5 rounded-[10px] text-[14px]"
            >
              Continue to {STEPS[step]} →
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting || uploading !== null}
              onClick={handlePublish}
              className="brand-btn px-6 py-2.5 rounded-[10px] text-[14px] flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? "Submitting..." : "Publish Listing"}
            </button>
          )}
        </div>
      </div>
        </>
      )}
    </div>
  );
}
