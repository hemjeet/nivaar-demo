"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  CheckCircle2,
  ExternalLink,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";

function VerifyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, authLoading, openAuthModal, refreshUser, showToast } = useApp();

  const [providerMode, setProviderMode] = useState<"cashfree" | "demo">("demo");
  const [starting, setStarting] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [demoModalId, setDemoModalId] = useState<string | null>(null);
  const [demoLast4, setDemoLast4] = useState("6172");
  const [consent, setConsent] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/providers", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.digilockerProvider) setProviderMode(d.digilockerProvider);
      })
      .catch(() => {});
  }, []);

  const completeVerification = useCallback(
    async (verificationId: string, customDemoLast4?: string) => {
      setCompleting(true);
      setError("");
      try {
        const res = await fetch("/api/auth/digilocker/callback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            verificationId,
            demoLast4: customDemoLast4,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "DigiLocker verification failed");
          return;
        }
        setDemoModalId(null);
        await refreshUser();
        showToast("Verified via DigiLocker! Posting & chat unlocked.");
        router.push("/dashboard");
      } finally {
        setCompleting(false);
      }
    },
    [refreshUser, router, showToast]
  );

  // Auto-complete when redirected back from real Cashfree DigiLocker
  useEffect(() => {
    const vid = searchParams.get("verification_id");
    const mode = searchParams.get("mode");
    if (!vid || !user || user.aadhaarVerified) return;
    if (mode === "demo") {
      setDemoModalId(vid);
    } else {
      completeVerification(vid);
    }
  }, [searchParams, user, completeVerification]);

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
      const res = await fetch("/api/auth/digilocker/start", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not start DigiLocker session");
        return;
      }
      if (data.mode === "demo") {
        setDemoModalId(data.verificationId);
      } else {
        window.location.href = data.url;
      }
    } finally {
      setStarting(false);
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
            Verify with DigiLocker
          </h1>
          <span
            className={`text-xs font-bold px-2 py-0.5 rounded-full ${
              providerMode === "cashfree"
                ? "brand-pill"
                : "bg-amber-100 text-amber-900"
            }`}
          >
            {providerMode === "cashfree" ? "Live DigiLocker" : "Demo Mode"}
          </span>
        </div>
        <p className="text-xs text-[#57585A] max-w-sm mx-auto">
          One-time verification via the official DigiLocker consent screen —{" "}
          <strong>you never type your 12-digit Aadhaar number on Nivaar</strong>.
        </p>
      </div>

      {!user ? (
        <div className="rounded-xl border border-[#E5E7EB] p-6 bg-white text-center space-y-3">
          <p className="text-xs text-[#57585A]">
            Log in or register first to verify your account with DigiLocker.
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
            Verified via DigiLocker
          </div>
          <p className="text-xs font-mono text-[#2C2C2D]">
            Masked Aadhaar: XXXX-XXXX-{user.aadhaarLast4 || "XXXX"}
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
      ) : (
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5 text-xs shadow-xs">
          <div className="space-y-2.5">
            {[
              "Redirects securely to the official DigiLocker Aadhaar consent screen",
              "Only your verified status, masked last 4 digits & unique hash are saved",
              "Enforces 1 real end-user identity per account (blocks repeat dealers)",
            ].map((item) => (
              <div key={item} className="flex items-start gap-2 text-[#2C2C2D]">
                <CheckCircle2 className="w-4 h-4 text-[#008F6F] shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-lg bg-[#F5F6F8] flex items-start gap-2.5 text-[#57585A]">
            <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#008F6F]" />
            <span>
              <strong>Privacy Guarantee:</strong> Nivaar never collects or stores your
              raw Aadhaar number or PDF copy.
            </span>
          </div>

          <label className="flex items-start gap-2 cursor-pointer text-[#2C2C2D]">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              I consent to one-time DigiLocker Aadhaar verification and confirm I am an
              individual end-user — not a dealer, shop, or broker.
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
                  ? "Confirming verification..."
                  : "Verify with DigiLocker"}
            </span>
            <ExternalLink className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Simulated DigiLocker Consent Screen (shown ONLY in Demo Mode until Cashfree keys are added) */}
      {demoModalId && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl bg-white shadow-2xl border border-[#E5E7EB] overflow-hidden">
            <div className="px-5 py-4 bg-[#1D4ED8] text-white flex items-center justify-between">
              <div>
                <div className="text-sm font-bold">DigiLocker Consent (Demo)</div>
                <div className="text-xs opacity-85">
                  Simulated until Cashfree DigiLocker keys are added
                </div>
              </div>
              <ShieldCheck className="w-6 h-6" />
            </div>

            <div className="p-5 space-y-4 text-xs">
              <p className="text-[#2C2C2D]">
                <strong>Nivaar NCR</strong> is requesting one-time confirmation of
                your <strong>Aadhaar Card</strong> from DigiLocker:
              </p>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] space-y-1 text-[#57585A]">
                <div>• Share: Masked UID (last 4 only) &amp; verification status</div>
                <div>• Purpose: End-user anti-spam &amp; anti-dealer check</div>
              </div>

              <label className="space-y-1 block">
                <span className="font-bold text-[#2C2C2D]">
                  Demo Masked Last 4 Digits (change to test duplicate blocking)
                </span>
                <input
                  maxLength={4}
                  value={demoLast4}
                  onChange={(e) => setDemoLast4(e.target.value.replace(/\D/g, ""))}
                  className="w-full px-3 py-2 rounded-md border border-[#D7D9DB] font-mono text-sm tracking-widest"
                />
              </label>

              {error && (
                <div className="p-2.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                  {error}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setDemoModalId(null)}
                  className="flex-1 py-2.5 rounded-md border border-[#D7D9DB] font-semibold text-[#57585A]"
                >
                  Deny
                </button>
                <button
                  type="button"
                  disabled={completing || demoLast4.length !== 4}
                  onClick={() => completeVerification(demoModalId, demoLast4)}
                  className="flex-1 py-2.5 rounded-md bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold disabled:opacity-50"
                >
                  {completing ? "Verifying..." : "Allow & Continue"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-lg mx-auto px-4 py-16 text-center text-xs text-[#73767C]">
          Loading DigiLocker verification...
        </div>
      }
    >
      <VerifyContent />
    </Suspense>
  );
}
