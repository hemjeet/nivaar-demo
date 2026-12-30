"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, Lock, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function VerifyPage() {
  const router = useRouter();
  const { user, authLoading, openAuthModal, refreshUser, showToast } = useApp();

  const [providerMode, setProviderMode] = useState<"cashfree" | "demo">("demo");
  const [aadhaarNumber, setAadhaarNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [refId, setRefId] = useState<string | undefined>(undefined);
  const [otpSent, setOtpSent] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [consent, setConsent] = useState(true);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/providers", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.aadhaarProvider) setProviderMode(d.aadhaarProvider);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleSendOtp = async () => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    setSendingOtp(true);
    setError("");
    setStatusMsg("");
    try {
      const res = await fetch("/api/auth/aadhaar/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aadhaarNumber, consent }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send Aadhaar OTP");
        return;
      }
      setRefId(data.refId);
      setOtpSent(true);
      setCooldown(30);
      setStatusMsg(data.message);
      if (data.mode === "demo") setOtp("123456");
      showToast(data.mode === "demo" ? "Demo OTP ready: 123456" : "UIDAI OTP sent!");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal("login");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/auth/aadhaar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aadhaarNumber, otp, refId, consent }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verification failed");
        return;
      }
      await refreshUser();
      showToast("Aadhaar verified! Posting & chat unlocked.");
      router.push("/dashboard");
    } finally {
      setSubmitting(false);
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
      <div className="space-y-1.5 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#EAF8F4] text-[#008F6F] flex items-center justify-center mx-auto">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <div className="flex items-center justify-center gap-2">
          <h1 className="text-2xl font-bold text-[#141414]">
            Aadhaar Verification
          </h1>
          <span
            className={`text-xs font-bold px-2 py-0.5 rounded-full ${
              providerMode === "cashfree"
                ? "brand-pill"
                : "bg-amber-100 text-amber-900"
            }`}
          >
            {providerMode === "cashfree" ? "Live OKYC" : "Demo Mode"}
          </span>
        </div>
        <p className="text-xs text-[#57585A] max-w-sm mx-auto">
          To eliminate spam, scam bots, and dealers across Delhi NCR, Nivaar
          requires one Aadhaar-verified identity per end-user account.
        </p>
      </div>

      {!user ? (
        <div className="rounded-xl border border-[#E5E7EB] p-6 bg-white text-center space-y-3">
          <p className="text-xs text-[#57585A]">Sign in first to verify your account.</p>
          <button
            onClick={() => openAuthModal("login")}
            className="brand-btn px-5 py-2.5 rounded-md text-xs font-bold"
          >
            Log in
          </button>
        </div>
      ) : user.aadhaarVerified ? (
        <div className="rounded-xl border border-[#008F6F]/40 bg-[#EAF8F4] p-6 text-center space-y-3">
          <BadgeCheck className="w-10 h-10 text-[#008F6F] mx-auto" />
          <div className="text-base font-bold text-[#00664F]">
            You are Aadhaar Verified
          </div>
          <p className="text-xs font-mono text-[#2C2C2D]">
            Masked ID: XXXX-XXXX-{user.aadhaarLast4 || "XXXX"}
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
        <form
          onSubmit={handleVerify}
          className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4 text-xs shadow-xs"
        >
          <div className="p-3 rounded-lg bg-[#F5F6F8] flex items-start gap-2.5 text-[#57585A]">
            <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#008F6F]" />
            <span>
              <strong>Privacy-First:</strong> Only the{" "}
              <strong>last 4 digits</strong> and a salted one-way hash (to block
              duplicate dealer accounts) are saved. Raw 12-digit Aadhaar numbers
              are never stored.
            </span>
          </div>

          <label className="space-y-1 block">
            <span className="font-bold text-[#2C2C2D]">
              12-digit Aadhaar Number
            </span>
            <div className="flex gap-2">
              <input
                value={aadhaarNumber}
                onChange={(e) => setAadhaarNumber(e.target.value)}
                placeholder="XXXX XXXX XXXX"
                className="flex-1 px-3.5 py-2.5 rounded-md border border-[#D7D9DB] font-mono text-sm tracking-wider focus:outline-none focus:border-[#008F6F]"
              />
              <button
                type="button"
                disabled={sendingOtp || cooldown > 0}
                onClick={handleSendOtp}
                className="brand-outline px-3.5 py-2.5 rounded-md text-xs font-bold whitespace-nowrap disabled:opacity-50"
              >
                {sendingOtp
                  ? "Sending..."
                  : cooldown > 0
                    ? `Resend (${cooldown}s)`
                    : otpSent
                      ? "Resend OTP"
                      : "Send OTP"}
              </button>
            </div>
          </label>

          <label className="flex items-start gap-2 cursor-pointer text-[#2C2C2D]">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              I consent to masked Aadhaar OKYC verification and confirm I am an
              individual end-user — not a dealer or shop.
            </span>
          </label>

          {statusMsg && (
            <div className="p-2.5 rounded-md bg-[#EAF8F4] text-[#00664F] font-medium">
              {statusMsg}
            </div>
          )}

          {otpSent && (
            <label className="space-y-1 block">
              <span className="font-bold text-[#2C2C2D]">
                Enter 6-digit UIDAI OTP{" "}
                {providerMode === "demo" && (
                  <code className="text-[#008F6F]">(123456)</code>
                )}
              </span>
              <input
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                maxLength={6}
                placeholder="6-digit OTP"
                className="w-full px-3.5 py-2.5 rounded-md border border-[#D7D9DB] font-mono text-sm tracking-widest focus:outline-none focus:border-[#008F6F]"
              />
            </label>
          )}

          {error && (
            <div className="p-2.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !otpSent}
            className="w-full brand-btn py-2.5 rounded-md text-sm font-bold"
          >
            {submitting ? "Verifying..." : "Verify Aadhaar & Unlock Posting"}
          </button>
        </form>
      )}
    </div>
  );
}
