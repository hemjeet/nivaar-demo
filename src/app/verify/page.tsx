"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  Lock,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";

const IS_DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

const ID_TYPES = [
  "Masked Aadhaar",
  "Driving License",
  "College ID",
  "Corporate Work ID",
  "Passport (Masked)",
] as const;

function VerifyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, authLoading, openAuthModal, refreshUser, showToast } = useApp();

  const [providerMode, setProviderMode] = useState<"cashfree" | "demo">("demo");
  const [starting, setStarting] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");

  // Private manual beta review state (disabled automatically in public demo!)
  const [idProofType, setIdProofType] = useState<(typeof ID_TYPES)[number]>("Masked Aadhaar");
  const [idProofUrl, setIdProofUrl] = useState<string | null>(null);
  const [last4Hint, setLast4Hint] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submittingManual, setSubmittingManual] = useState(false);

  useEffect(() => {
    fetch("/api/auth/providers", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.digilockerProvider) setProviderMode(d.digilockerProvider);
      })
      .catch(() => {});
  }, []);

  const completeDigilocker = useCallback(
    async (verificationId: string) => {
      setCompleting(true);
      setError("");
      try {
        const res = await fetch("/api/auth/digilocker/callback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ verificationId }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Verification could not be completed.");
          return;
        }
        await refreshUser();
        showToast("Account verified! Posting and messaging are now unlocked.");
        router.push("/dashboard");
      } finally {
        setCompleting(false);
      }
    },
    [refreshUser, router, showToast]
  );

  useEffect(() => {
    const vid = searchParams.get("verification_id");
    const mode = searchParams.get("mode");
    if (!vid || mode === "demo" || !user || user.aadhaarVerified) return;
    completeDigilocker(vid);
  }, [searchParams, user, completeDigilocker]);

  const handleStartDigilocker = async () => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    if (!consent) {
      setError("Please confirm consent before continuing.");
      return;
    }
    setStarting(true);
    setError("");
    try {
      const res = await fetch("/api/auth/digilocker/start", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not start DigiLocker verification.");
        return;
      }
      window.location.href = data.url;
    } finally {
      setStarting(false);
    }
  };

  const handleUploadId = async (file: File) => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    if (IS_DEMO) {
      setError("Real document uploads are disabled in the public demo.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", "bill");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed. Please try another JPG, PNG, or WebP image.");
        return;
      }
      setIdProofUrl(data.url);
      showToast("Redacted ID uploaded privately");
    } catch {
      setError("Network error during upload. Please retry.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmitManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal("login");
      return;
    }
    if (IS_DEMO) {
      setError("Document submission is disabled in the public demo.");
      return;
    }
    if (!idProofUrl) {
      setError("Please upload a redacted photo of your ID first.");
      return;
    }
    if (!consent) {
      setError("Please confirm your consent before submitting.");
      return;
    }
    setSubmittingManual(true);
    setError("");
    try {
      const res = await fetch("/api/auth/verify-manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idProofUrl,
          idProofType,
          last4Hint,
          consent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Submission failed. Please try again.");
        return;
      }
      await refreshUser();
      showToast("Submitted for review by our trust team.");
    } catch {
      setError("Network error while submitting. Please retry.");
    } finally {
      setSubmittingManual(false);
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center text-[13px] text-[#53615D]">
        Checking verification status...
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-10 space-y-6">
      <div className="space-y-2 text-center">
        <div className="w-14 h-14 rounded-2xl bg-[#E9F1EE] text-[#124B43] flex items-center justify-center mx-auto">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <h1 className="font-heading text-2xl font-extrabold text-[#172522]">
            Trust &amp; Identity Verification
          </h1>
          <span
            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
              IS_DEMO
                ? "bg-[#B9EA66] text-[#172522]"
                : providerMode === "cashfree"
                  ? "brand-pill"
                  : "bg-[#EFF2EB] text-[#4B5C57]"
            }`}
          >
            {IS_DEMO
              ? "Demo (Simulated)"
              : providerMode === "cashfree"
                ? "DigiLocker Live"
                : "Manual Beta Review"}
          </span>
        </div>
        <p className="text-[13px] text-[#4B5C57] max-w-md mx-auto leading-relaxed">
          Only verified individual owners can list or message sellers — keeping Nivaar
          free from dealers and spam.
        </p>
      </div>

      {/* Clear Roadmap Distinguishing Planned vs Manual vs Demo */}
      <div className="card-surface p-4 space-y-2 text-[12px] text-[#4B5C57]">
        <div className="font-semibold text-[#172522] flex items-center gap-1.5">
          <Info className="w-4 h-4 text-[#124B43]" />
          How verification works on Nivaar
        </div>
        <ul className="space-y-1 pl-5 list-disc">
          <li>
            <strong>Planned (Production):</strong> Automated{" "}
            <strong>DigiLocker</strong> consent — zero ID images stored on Nivaar.
          </li>
          <li>
            <strong>Current Beta:</strong> Private manual review of a{" "}
            <strong>redacted</strong> ID (personal details blurred). Never shown publicly.
          </li>
          <li>
            <strong>Demo Sandbox:</strong> Simulated status only — real ID uploads
            are disabled for your safety.
          </li>
        </ul>
      </div>

      {!user ? (
        <div className="card-surface p-6 text-center space-y-3">
          <p className="text-[13px] text-[#4B5C57]">
            Log in or register first to check or complete verification.
          </p>
          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={() => openAuthModal("register")}
              className="brand-btn px-5 py-2.5 rounded-[10px] text-[13px]"
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              className="brand-outline px-5 py-2.5 rounded-[10px] text-[13px]"
            >
              Log in
            </button>
          </div>
        </div>
      ) : user.aadhaarVerified ? (
        <div className="rounded-xl border border-[#124B43]/25 bg-[#E9F1EE] p-6 text-center space-y-3">
          <BadgeCheck className="w-10 h-10 text-[#124B43] mx-auto" />
          <div className="font-heading text-base font-bold text-[#124B43]">
            ID Verified{IS_DEMO ? " (Simulated Demo)" : ""}
          </div>
          <p className="text-[13px] text-[#4B5C57] max-w-xs mx-auto">
            Your account is approved to post listings and message sellers. Identity
            details and digits are never shown publicly.
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <Link
              href="/sell"
              className="brand-btn px-5 py-2 rounded-[10px] text-[13px]"
            >
              Sell Your Gadget
            </Link>
            <Link
              href="/dashboard"
              className="brand-outline px-5 py-2 rounded-[10px] text-[13px]"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>
      ) : IS_DEMO ? (
        <div className="card-surface p-6 space-y-4 text-[13px]">
          <div className="rounded-[10px] bg-amber-50 border border-amber-200 p-4 text-amber-900 space-y-1.5">
            <div className="font-bold flex items-center gap-1.5">
              <Lock className="w-4 h-4 shrink-0" />
              Real document uploads disabled in demo
            </div>
            <p className="leading-relaxed text-[12px]">
              Please <strong>do not upload real Aadhaar, PAN, Passport, or ID photos</strong>{" "}
              in this public preview. Live verification will use official{" "}
              <strong>DigiLocker</strong> consent in production.
            </p>
          </div>
          <p className="text-[#4B5C57] text-[12px] leading-relaxed">
            Want to test verified features (posting &amp; messaging)? Switch to one of
            the pre-verified sample accounts from the <strong>Log in</strong> menu.
          </p>
          <button
            type="button"
            onClick={() => openAuthModal("login")}
            className="w-full brand-btn py-2.5 rounded-[10px] text-[14px]"
          >
            Switch Demo Account
          </button>
        </div>
      ) : user.idReviewStatus === "PENDING" ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center space-y-3">
          <Clock className="w-10 h-10 text-amber-600 mx-auto" />
          <div className="font-heading text-base font-bold text-amber-900">
            Verification Under Review
          </div>
          <p className="text-[13px] text-amber-800 max-w-sm mx-auto">
            Your redacted <strong>{user.idProofType || "ID proof"}</strong> is stored
            privately and awaiting review by our trust team. Posting and chat unlock
            right after approval.
          </p>
          <Link
            href="/dashboard"
            className="inline-block px-5 py-2 rounded-[10px] bg-white border border-amber-300 text-amber-900 text-[13px] font-semibold"
          >
            Back to Dashboard
          </Link>
        </div>
      ) : providerMode === "cashfree" ? (
        <div className="card-surface p-6 space-y-5 text-[13px]">
          <div className="space-y-2.5">
            {[
              "Redirects securely to the official DigiLocker consent screen",
              "No raw ID documents or numbers are stored on Nivaar",
              "Enforces one real individual account per identity",
            ].map((item) => (
              <div key={item} className="flex items-start gap-2 text-[#172522]">
                <CheckCircle2 className="w-4 h-4 text-[#124B43] shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          <label className="flex items-start gap-2 cursor-pointer text-[#172522]">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              I consent to one-time DigiLocker verification and confirm I am an
              individual end-user, not a dealer.
            </span>
          </label>

          {error && (
            <div className="p-2.5 rounded-[10px] bg-rose-50 border border-rose-200 text-rose-800 font-medium">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={starting || completing}
            onClick={handleStartDigilocker}
            className="w-full brand-btn py-3 rounded-[10px] text-[14px] flex items-center justify-center gap-2"
          >
            <span>
              {starting
                ? "Opening DigiLocker..."
                : completing
                  ? "Confirming..."
                  : "Verify with DigiLocker"}
            </span>
            <ExternalLink className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmitManual} className="card-surface p-6 space-y-4 text-[13px]">
          {user.idReviewStatus === "REJECTED" && (
            <div className="p-3 rounded-[10px] bg-rose-50 border border-rose-200 text-rose-800">
              <strong>Previous submission rejected:</strong>{" "}
              {user.idReviewNote || "Please upload a clearer redacted ID photo."}
            </div>
          )}

          <div className="p-3.5 rounded-[10px] bg-[#F7F8F4] border border-[#E3E7DF] flex items-start gap-2.5 text-[#4B5C57] text-[12px]">
            <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#124B43]" />
            <span>
              <strong>Privacy first:</strong> Blur or cover the first 8 digits of
              Aadhaar (or full ID number) before uploading. Files are stored privately
              and accessed only via a short-lived link by our trust team during review.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 block">
              <span className="font-semibold text-[#172522]">ID Type *</span>
              <select
                value={idProofType}
                onChange={(e) =>
                  setIdProofType(e.target.value as (typeof ID_TYPES)[number])
                }
                className="input-field"
              >
                {ID_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 block">
              <span className="font-semibold text-[#172522]">
                Last 4 digits (optional)
              </span>
              <input
                maxLength={4}
                value={last4Hint}
                onChange={(e) => setLast4Hint(e.target.value.replace(/\D/g, ""))}
                placeholder="e.g. 6172"
                className="input-field font-mono tracking-widest"
              />
            </label>
          </div>

          <label className="w-full h-32 rounded-xl border-2 border-dashed border-[#CFD6CC] hover:border-[#124B43] bg-[#F7F8F4] flex flex-col items-center justify-center gap-1.5 cursor-pointer transition text-center px-4">
            {idProofUrl ? (
              <>
                <CheckCircle2 className="w-6 h-6 text-[#124B43]" />
                <div className="font-semibold text-[#124B43]">
                  Redacted ID attached privately
                </div>
                <div className="text-[12px] text-[#53615D]">Click to replace image</div>
              </>
            ) : (
              <>
                <Upload className="w-6 h-6 text-[#124B43]" />
                <div className="font-semibold text-[#172522]">
                  {uploading
                    ? "Uploading privately..."
                    : "Upload Redacted ID (JPG / PNG / WebP)"}
                </div>
                <div className="text-[12px] text-[#53615D]">
                  Max 5 MB · Never displayed publicly
                </div>
              </>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUploadId(f);
              }}
            />
          </label>

          <label className="flex items-start gap-2 cursor-pointer text-[#172522]">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              I confirm this ID belongs to me and I am an individual owner — not a
              dealer, shop, or broker.
            </span>
          </label>

          {error && (
            <div className="p-2.5 rounded-[10px] bg-rose-50 border border-rose-200 text-rose-800 font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submittingManual || uploading || !idProofUrl}
            className="w-full brand-btn py-3 rounded-[10px] text-[14px]"
          >
            {submittingManual ? "Submitting..." : "Submit for Review"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-lg mx-auto px-4 py-16 text-center text-[13px] text-[#53615D]">
          Loading verification...
        </div>
      }
    >
      <VerifyContent />
    </Suspense>
  );
}
