"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, Lock, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function VerifyPage() {
  const router = useRouter();
  const { user, authLoading, openAuthModal, refreshUser, showToast } = useApp();

  const [aadhaarNumber, setAadhaarNumber] = useState("4821 9034 6172");
  const [otp, setOtp] = useState("123456");
  const [consent, setConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal();
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/auth/aadhaar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aadhaarNumber, otp, consent }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verification failed");
        return;
      }
      await refreshUser();
      showToast("Aadhaar verified! You can now post & message.");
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
        <h1 className="text-2xl font-bold text-[#141414]">
          Aadhaar Verification (End-User Only)
        </h1>
        <p className="text-xs text-[#57585A] max-w-sm mx-auto">
          To eliminate spam, scam bots, and commercial dealers across Delhi NCR,
          Nivaar requires Aadhaar-verified identities before posting or chatting.
        </p>
      </div>

      {!user ? (
        <div className="rounded-xl border border-[#E5E7EB] p-6 bg-white text-center space-y-3">
          <p className="text-xs text-[#57585A]">Sign in first to verify your account.</p>
          <button
            onClick={() => openAuthModal()}
            className="brand-btn px-5 py-2.5 rounded-md text-xs font-bold"
          >
            Sign in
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
              <strong>MVP Privacy Notice:</strong> This is a local DigiLocker/UIDAI
              simulation. Enter any 12-digit number with OTP{" "}
              <code className="font-bold text-[#00664F]">123456</code>. Only the{" "}
              <strong>last 4 digits</strong> are saved — raw Aadhaar numbers are
              never stored.
            </span>
          </div>

          <label className="space-y-1 block">
            <span className="font-bold text-[#2C2C2D]">
              12-digit Aadhaar Number (Demo)
            </span>
            <input
              value={aadhaarNumber}
              onChange={(e) => setAadhaarNumber(e.target.value)}
              placeholder="XXXX XXXX XXXX"
              className="w-full px-3.5 py-2.5 rounded-md border border-[#D7D9DB] font-mono text-sm tracking-wider focus:outline-none focus:border-[#008F6F]"
            />
          </label>

          <label className="space-y-1 block">
            <span className="font-bold text-[#2C2C2D]">
              UIDAI OTP (use <code className="text-[#008F6F]">123456</code>)
            </span>
            <input
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              maxLength={6}
              className="w-full px-3.5 py-2.5 rounded-md border border-[#D7D9DB] font-mono text-sm tracking-widest focus:outline-none focus:border-[#008F6F]"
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
              I consent to masked Aadhaar verification and confirm I am an individual
              end-user, not a dealer, shop, or broker.
            </span>
          </label>

          {error && (
            <div className="p-2.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full brand-btn py-2.5 rounded-md text-sm font-bold"
          >
            {submitting ? "Verifying..." : "Verify Aadhaar & Unlock Posting"}
          </button>
        </form>
      )}
    </div>
  );
}
