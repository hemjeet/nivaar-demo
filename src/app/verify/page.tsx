"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Lock,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";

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
  const [consent, setConsent] = useState(true);
  const [error, setError] = useState("");

  // Manual ID verification state (used cleanly until DigiLocker keys are added)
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
          setError(data.error || "DigiLocker verification failed");
          return;
        }
        await refreshUser();
        showToast("Verified via DigiLocker! Posting & chat unlocked.");
        router.push("/dashboard");
      } finally {
        setCompleting(false);
      }
    },
    [refreshUser, router, showToast]
  );

  // Auto-complete when redirected back from live Cashfree DigiLocker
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
      setError("Please confirm end-user consent before continuing.");
      return;
    }
    setStarting(true);
    setError("");
    try {
      const res = await fetch("/api/auth/digilocker/start", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not start DigiLocker session");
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
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", "bill"); // Routes straight into PRIVATE locked S3 bucket!
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "ID upload failed");
        return;
      }
      setIdProofUrl(data.url);
      showToast("Redacted ID uploaded privately to S3");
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
    if (!idProofUrl) {
      setError("Please upload a redacted photo of your ID first.");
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
        setError(data.error || "Submission failed");
        return;
      }
      await refreshUser();
      showToast("Submitted for quick admin review!");
    } finally {
      setSubmittingManual(false);
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center text-xs text-[#73767C]">
        Checking verification status...
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-10 space-y-6">
      <div className="space-y-2 text-center">
        <div className="w-14 h-14 rounded-2xl bg-[#EAF8F4] text-[#008F6F] flex items-center justify-center mx-auto">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <div className="flex items-center justify-center gap-2">
          <h1 className="text-2xl font-bold text-[#141414]">
            {providerMode === "cashfree"
              ? "Verify with DigiLocker"
              : "End-User ID Verification"}
          </h1>
          <span
            className={`text-xs font-bold px-2 py-0.5 rounded-full ${
              providerMode === "cashfree"
                ? "brand-pill"
                : "bg-[#F5F6F8] text-[#57585A]"
            }`}
          >
            {providerMode === "cashfree" ? "Live DigiLocker" : "Beta Review"}
          </span>
        </div>
        <p className="text-xs text-[#57585A] max-w-sm mx-auto">
          {providerMode === "cashfree"
            ? "One-time verification via the official DigiLocker consent screen."
            : "Upload a redacted ID into our strictly private S3 vault. Reviewed fast in /admin to keep dealers & spammers out."}
        </p>
      </div>

      {!user ? (
        <div className="rounded-xl border border-[#E5E7EB] p-6 bg-white text-center space-y-3">
          <p className="text-xs text-[#57585A]">
            Log in or register first to verify your end-user account.
          </p>
          <div className="flex justify-center gap-2">
            <button
              onClick={() => openAuthModal("register")}
              className="brand-btn px-5 py-2.5 rounded-md text-xs font-bold"
            >
              Register
            </button>
            <button
              onClick={() => openAuthModal("login")}
              className="brand-outline px-5 py-2.5 rounded-md text-xs font-bold"
            >
              Log in
            </button>
          </div>
        </div>
      ) : user.aadhaarVerified ? (
        <div className="rounded-xl border border-[#008F6F]/40 bg-[#EAF8F4] p-6 text-center space-y-3">
          <BadgeCheck className="w-10 h-10 text-[#008F6F] mx-auto" />
          <div className="text-base font-bold text-[#00664F]">
            You are Verified!
          </div>
          <p className="text-xs font-mono text-[#2C2C2D]">
            {user.aadhaarLast4
              ? `Masked ID: XXXX-XXXX-${user.aadhaarLast4}`
              : "End-user identity confirmed"}
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <Link
              href="/sell"
              className="brand-btn px-5 py-2 rounded-md text-xs font-bold"
            >
              Post a Gadget
            </Link>
            <Link
              href="/dashboard"
              className="brand-outline px-5 py-2 rounded-md text-xs font-bold"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>
      ) : user.idReviewStatus === "PENDING" ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center space-y-3">
          <Clock className="w-10 h-10 text-amber-600 mx-auto" />
          <div className="text-base font-bold text-amber-900">
            Verification Under Review
          </div>
          <p className="text-xs text-amber-800 max-w-sm mx-auto">
            Your redacted <strong>{user.idProofType || "ID proof"}</strong> is stored
            privately in our encrypted S3 bucket. An admin will approve it shortly —
            posting &amp; chat unlock immediately after approval.
          </p>
          <Link
            href="/dashboard"
            className="inline-block px-5 py-2 rounded-md bg-white border border-amber-300 text-amber-900 text-xs font-bold"
          >
            Back to Dashboard
          </Link>
        </div>
      ) : providerMode === "cashfree" ? (
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5 text-xs shadow-xs">
          <div className="space-y-2.5">
            {[
              "Redirects securely to the official DigiLocker consent screen",
              "Only your verified status, masked last 4 digits & unique hash are saved",
              "Enforces 1 real end-user identity per account",
            ].map((item) => (
              <div key={item} className="flex items-start gap-2 text-[#2C2C2D]">
                <CheckCircle2 className="w-4 h-4 text-[#008F6F] shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          <label className="flex items-start gap-2 cursor-pointer text-[#2C2C2D]">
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
            <div className="p-2.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 font-medium">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={starting || completing}
            onClick={handleStartDigilocker}
            className="w-full brand-btn py-3 rounded-md text-sm font-bold flex items-center justify-center gap-2"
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
        <form
          onSubmit={handleSubmitManual}
          className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4 text-xs shadow-xs"
        >
          {user.idReviewStatus === "REJECTED" && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
              <strong>Previous ID rejected:</strong>{" "}
              {user.idReviewNote || "Please upload a clearer redacted ID photo."}
            </div>
          )}

          <div className="p-3 rounded-lg bg-[#F5F6F8] flex items-start gap-2.5 text-[#57585A]">
            <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#008F6F]" />
            <span>
              <strong>Private S3 Vault:</strong> Blur/cover the first 8 digits of
              Aadhaar (or full ID number) before uploading. Files go to our{" "}
              <strong>strictly private S3 bucket</strong> — only an admin sees a
              10-minute expiring preview to approve you.{" "}
              <em>
                (DigiLocker auto-verify activates once business KYC keys are added.)
              </em>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 block">
              <span className="font-bold text-[#2C2C2D]">ID Type *</span>
              <select
                value={idProofType}
                onChange={(e) =>
                  setIdProofType(e.target.value as (typeof ID_TYPES)[number])
                }
                className="w-full px-3 py-2.5 rounded-md border border-[#D7D9DB] bg-white"
              >
                {ID_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 block">
              <span className="font-bold text-[#2C2C2D]">
                Last 4 digits (optional)
              </span>
              <input
                maxLength={4}
                value={last4Hint}
                onChange={(e) => setLast4Hint(e.target.value.replace(/\D/g, ""))}
                placeholder="e.g. 6172"
                className="w-full px-3 py-2.5 rounded-md border border-[#D7D9DB] font-mono tracking-widest"
              />
            </label>
          </div>

          <label className="w-full h-32 rounded-xl border-2 border-dashed border-[#D7D9DB] hover:border-[#008F6F] bg-[#FAFAFB] flex flex-col items-center justify-center gap-1.5 cursor-pointer transition text-center px-4">
            {idProofUrl ? (
              <>
                <CheckCircle2 className="w-6 h-6 text-[#008F6F]" />
                <div className="font-bold text-[#00664F]">
                  Redacted ID uploaded privately!
                </div>
                <div className="text-[#73767C]">Click to replace image</div>
              </>
            ) : (
              <>
                <Upload className="w-6 h-6 text-[#008F6F]" />
                <div className="font-bold text-[#141414]">
                  {uploading
                    ? "Uploading to private S3..."
                    : "Upload Redacted ID (JPG / PNG / WebP)"}
                </div>
                <div className="text-[#73767C]">Max 5 MB · Never shown publicly</div>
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

          <label className="flex items-start gap-2 cursor-pointer text-[#2C2C2D]">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              I confirm this ID belongs to me and I am an individual end-user — not a
              dealer, shop, or broker.
            </span>
          </label>

          {error && (
            <div className="p-2.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submittingManual || uploading || !idProofUrl}
            className="w-full brand-btn py-3 rounded-md text-sm font-bold"
          >
            {submittingManual ? "Submitting..." : "Submit ID for Verification"}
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
        <div className="max-w-lg mx-auto px-4 py-16 text-center text-xs text-[#73767C]">
          Loading verification...
        </div>
      }
    >
      <VerifyContent />
    </Suspense>
  );
}
