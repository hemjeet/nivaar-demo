"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldAlert, CheckCircle2 } from "lucide-react";
import { CURRENT_TERMS_VERSION } from "@/lib/constants";
import { useApp } from "./AppProvider";

export function needsPolicyReconsent(
  user: {
    termsVersion?: string | null;
    termsAcceptedAt?: string | null;
    privacyAcceptedAt?: string | null;
    age18ConfirmedAt?: string | null;
    endUserConfirmedAt?: string | null;
  } | null
): boolean {
  if (!user) return false;
  return (
    user.termsVersion !== CURRENT_TERMS_VERSION ||
    !user.termsAcceptedAt ||
    !user.privacyAcceptedAt ||
    !user.age18ConfirmedAt ||
    !user.endUserConfirmedAt
  );
}

export function ReconsentBanner({ compact = false }: { compact?: boolean }) {
  const { user, refreshUser, showToast } = useApp();
  const [endUserOnly, setEndUserOnly] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!needsPolicyReconsent(user)) return null;

  const allChecked =
    endUserOnly && ageConfirmed && termsAccepted && privacyAccepted;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allChecked) {
      setError("Please review and check all four confirmations before saving.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/auth/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endUserOnly: true,
          ageConfirmed: true,
          termsAccepted: true,
          privacyAccepted: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not record your confirmation. Please try again.");
        return;
      }
      await refreshUser();
      showToast("Updated policies and eligibility confirmations recorded.");
    } catch {
      setError("Network error while saving confirmation. Please retry.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-xl border border-amber-300 bg-amber-50/70 ${
        compact ? "p-4 space-y-3" : "p-5 space-y-3.5"
      }`}
    >
      <div className="flex items-start gap-2.5">
        <ShieldAlert className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <h2 className="font-heading text-sm font-bold text-amber-950">
            Action requested: Review updated multi-vertical policies ({CURRENT_TERMS_VERSION})
          </h2>
          <p className="text-xs text-amber-900/90 leading-relaxed">
            Nivaar Marketplace now spans Electronics, Furniture &amp; Home, Vehicles, and
            Properties. We do not assume acceptance — please explicitly review and confirm
            the updated policies and eligibility rules below.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#172522]">
        <label className="flex items-start gap-2 rounded-lg bg-white/80 border border-amber-200 px-3 py-2 cursor-pointer">
          <input
            type="checkbox"
            checked={endUserOnly}
            onChange={(e) => setEndUserOnly(e.target.checked)}
            className="mt-0.5 accent-[#124B43]"
          />
          <span>I am an individual end-user (not a dealer, shop, or broker).</span>
        </label>
        <label className="flex items-start gap-2 rounded-lg bg-white/80 border border-amber-200 px-3 py-2 cursor-pointer">
          <input
            type="checkbox"
            checked={ageConfirmed}
            onChange={(e) => setAgeConfirmed(e.target.checked)}
            className="mt-0.5 accent-[#124B43]"
          />
          <span>I confirm that I am 18 years of age or older.</span>
        </label>
        <label className="flex items-start gap-2 rounded-lg bg-white/80 border border-amber-200 px-3 py-2 cursor-pointer">
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            className="mt-0.5 accent-[#124B43]"
          />
          <span>
            I have read and accept the updated{" "}
            <Link href="/terms" className="font-semibold text-[#124B43] underline">
              Terms of Service
            </Link>
            .
          </span>
        </label>
        <label className="flex items-start gap-2 rounded-lg bg-white/80 border border-amber-200 px-3 py-2 cursor-pointer">
          <input
            type="checkbox"
            checked={privacyAccepted}
            onChange={(e) => setPrivacyAccepted(e.target.checked)}
            className="mt-0.5 accent-[#124B43]"
          />
          <span>
            I have read and accept the updated{" "}
            <Link href="/privacy" className="font-semibold text-[#124B43] underline">
              Privacy Policy
            </Link>
            .
          </span>
        </label>
      </div>

      {error && (
        <div className="text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-amber-900/80">
          Your timestamped confirmation is saved solely to your account record.
        </span>
        <button
          type="submit"
          disabled={submitting || !allChecked}
          className="brand-btn px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          {submitting ? "Saving..." : "Confirm & Record Consent"}
        </button>
      </div>
    </form>
  );
}
