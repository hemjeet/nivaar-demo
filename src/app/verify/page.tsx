"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  CheckCircle2,
  Clock,
  Info,
  Lock,
  MailCheck,
  Send,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import type { VerificationTierConfig } from "@/lib/verificationProviders";

const IS_DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

function VerifyContent() {
  const router = useRouter();
  const { user, authLoading, openAuthModal, refreshUser, showToast } = useApp();

  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [deliveryMode, setDeliveryMode] = useState<"resend" | "simulated">("simulated");
  const [expiresMinutes, setExpiresMinutes] = useState(10);
  const [error, setError] = useState("");
  const [tiers, setTiers] = useState<VerificationTierConfig[]>([]);
  const [limitSummary, setLimitSummary] = useState<string>("");

  useEffect(() => {
    if (user?.email && !email) {
      setEmail(user.email);
    }
  }, [user?.email, email]);

  useEffect(() => {
    fetch("/api/auth/providers", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.emailProvider) setDeliveryMode(d.emailProvider);
        if (Array.isArray(d.tiers)) setTiers(d.tiers);
      })
      .catch(() => {});

    fetch("/api/config/marketplace", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.verticals) && d.verticals.length > 0) {
          const text = d.verticals
            .map(
              (v: { shortLabel?: string; label?: string; maxActiveListings?: number }) =>
                `${v.shortLabel || v.label}: ${v.maxActiveListings}`
            )
            .join(" · ");
          setLimitSummary(text);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => {
      setCooldown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!user) {
      openAuthModal("login");
      return;
    }
    setError("");
    setSending(true);
    try {
      const res = await fetch("/api/auth/email-otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.retryAfterSec) setCooldown(Number(data.retryAfterSec));
        setError(data.error || "Could not send verification code.");
        return;
      }
      setCodeSent(true);
      setCode("");
      setCooldown(Number(data.cooldownSec || 60));
      setExpiresMinutes(Number(data.expiresMinutes || 10));
      setDeliveryMode(data.mode || "simulated");
      setDemoCode(data.demoCode || null);
      showToast(
        data.mode === "simulated"
          ? "Simulated OTP generated (demo/dev mode)"
          : `6-digit code sent to ${data.email}`
      );
    } catch {
      setError("Network error while sending code. Please retry.");
    } finally {
      setSending(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal("login");
      return;
    }
    setError("");
    setVerifying(true);
    try {
      const res = await fetch("/api/auth/email-otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: code.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verification failed. Please check the code.");
        return;
      }
      await refreshUser();
      showToast("Email verified! Posting and messaging are now unlocked.");
      router.push("/dashboard");
    } catch {
      setError("Network error while verifying code. Please retry.");
    } finally {
      setVerifying(false);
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
          <MailCheck className="w-8 h-8" />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <h1 className="font-heading text-2xl font-extrabold text-[#172522]">
            Email Verification
          </h1>
          <span
            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
              deliveryMode === "resend"
                ? "brand-pill"
                : "bg-[#B9EA66] text-[#172522]"
            }`}
          >
            {deliveryMode === "resend"
              ? "Live Email OTP"
              : IS_DEMO
                ? "Demo (Simulated OTP)"
                : "Dev (Simulated OTP)"}
          </span>
        </div>
        <p className="text-[13px] text-[#4B5C57] max-w-md mx-auto leading-relaxed">
          Verify your email address with a one-time 6-digit code to unlock posting
          and messaging on Nivaar.
        </p>
      </div>

      {/* Clear Distinction: What Email Verified Means */}
      <div className="card-surface p-4 space-y-1.5 text-[12px] text-[#4B5C57]">
        <div className="font-semibold text-[#172522] flex items-center gap-1.5">
          <Info className="w-4 h-4 text-[#124B43]" />
          What the &ldquo;Email Verified&rdquo; badge means
        </div>
        <p className="leading-relaxed">
          <strong>Email Verified</strong> confirms control of an email inbox only
          — it does <strong>not</strong> confirm government identity, vehicle
          ownership, title deeds, or RERA registration. Always inspect items,
          vehicles, properties, and supporting documents in person before paying.
        </p>
      </div>

      {!user ? (
        <div className="card-surface p-6 text-center space-y-3">
          <p className="text-[13px] text-[#4B5C57]">
            Log in or register first to verify your email address.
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
      ) : user.emailVerified ? (
        <div className="rounded-xl border border-[#124B43]/25 bg-[#E9F1EE] p-6 text-center space-y-3">
          <MailCheck className="w-10 h-10 text-[#124B43] mx-auto" />
          <div className="font-heading text-base font-bold text-[#124B43]">
            Email Verified
          </div>
          <p className="text-[13px] text-[#4B5C57] max-w-xs mx-auto">
            <strong>{user.email || "Your email"}</strong> is confirmed. Posting
            {limitSummary ? ` (${limitSummary})` : " (within per-vertical limits)"} and
            buyer/seller messaging are unlocked.
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <Link
              href="/sell"
              className="brand-btn px-5 py-2 rounded-[10px] text-[13px]"
            >
              Post a Listing
            </Link>
            <Link
              href="/dashboard"
              className="brand-outline px-5 py-2 rounded-[10px] text-[13px]"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>
      ) : (
        <div className="card-surface p-6 space-y-5 text-[13px]">
          <form onSubmit={handleSendOtp} className="space-y-3">
            <label className="space-y-1 block">
              <span className="font-semibold text-[#172522]">
                Email Address *
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (codeSent) {
                    setCodeSent(false);
                    setDemoCode(null);
                  }
                }}
                placeholder="you@example.com"
                className="input-field"
              />
            </label>

            <button
              type="submit"
              disabled={sending || cooldown > 0}
              className={`w-full py-2.5 rounded-[10px] text-[13px] font-semibold flex items-center justify-center gap-2 transition ${
                codeSent ? "brand-outline" : "brand-btn"
              }`}
            >
              <Send className="w-4 h-4" />
              <span>
                {sending
                  ? "Sending code..."
                  : cooldown > 0
                    ? `Resend code in ${cooldown}s`
                    : codeSent
                      ? "Resend 6-digit Code"
                      : "Send 6-digit Code"}
              </span>
            </button>
          </form>

          {demoCode && (
            <div className="rounded-[10px] bg-amber-50 border border-amber-200 p-3.5 text-amber-900 space-y-1">
              <div className="text-[12px] font-bold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                Simulated OTP Preview (Demo / Dev only)
              </div>
              <p className="text-[12px]">
                No real email was sent. Enter this code below to test verification:{" "}
                <strong className="font-mono text-sm tracking-widest bg-white px-2 py-0.5 rounded border border-amber-300">
                  {demoCode}
                </strong>
              </p>
            </div>
          )}

          {codeSent && (
            <form
              onSubmit={handleVerifyOtp}
              className="space-y-3 pt-4 border-t border-[#EFF2EB]"
            >
              <div className="flex items-center justify-between text-[12px] text-[#53615D]">
                <span>Enter the 6-digit code</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Expires in {expiresMinutes} min
                </span>
              </div>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="••••••"
                aria-label="6-digit email verification code"
                className="input-field font-mono text-center text-lg tracking-[0.5em]"
              />
              <button
                type="submit"
                disabled={verifying || code.length !== 6}
                className="w-full brand-btn py-3 rounded-[10px] text-[14px] flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{verifying ? "Verifying..." : "Verify Email & Unlock"}</span>
              </button>
              <p className="text-[11px] text-[#667570] text-center">
                Max 5 attempts per code · Resend available every 60 seconds.
              </p>
            </form>
          )}

          {error && (
            <div className="p-2.5 rounded-[10px] bg-rose-50 border border-rose-200 text-rose-800 font-medium text-[12px]">
              {error}
            </div>
          )}
        </div>
      )}

      {/* Optional & Future Verification Tiers (Extensible Roadmap) */}
      <div className="card-surface p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#124B43]" />
          <h2 className="font-heading text-[14px] font-bold text-[#172522]">
            Optional &amp; Planned Verification
          </h2>
        </div>
        <div className="space-y-2.5 text-[12px]">
          {(tiers.length > 0
            ? tiers.filter((t) => t.id !== "email")
            : [
                {
                  id: "sms",
                  label: "Mobile SMS OTP",
                  provider: "MSG91",
                  status: "planned",
                  requiredForMvp: false,
                  summary:
                    "Planned optional mobile check once DLT SMS template onboarding completes.",
                  badgeLabel: "Phone Verified",
                },
                {
                  id: "identity",
                  label: "Government ID (Aadhaar / DigiLocker)",
                  provider: "DigiLocker (Planned)",
                  status: "planned",
                  requiredForMvp: false,
                  summary:
                    "Optional future trust badge via authorized DigiLocker consent. Not required for MVP.",
                  badgeLabel: "Planned",
                },
              ]
          ).map((tier) => (
            <div
              key={tier.id}
              className="rounded-[10px] bg-[#F7F8F4] border border-[#E3E7DF] p-3 flex items-start gap-2.5"
            >
              {tier.id === "sms" ? (
                <Smartphone className="w-4 h-4 text-[#53615D] shrink-0 mt-0.5" />
              ) : (
                <BadgeCheck className="w-4 h-4 text-[#53615D] shrink-0 mt-0.5" />
              )}
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#172522]">{tier.label}</span>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white border border-[#E3E7DF] text-[#53615D]">
                    Not required ·{" "}
                    {tier.status === "active" ? "Optional" : "Planned"}
                  </span>
                </div>
                <p className="text-[#53615D] leading-relaxed">{tier.summary}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-[#667570] leading-relaxed">
          All accounts remain protected by our 18+ age declaration, individual
          end-user declaration, per-vertical active listing limits
          {limitSummary ? ` (${limitSummary})` : ""}, anti-spam rate limits, and
          community moderation.
        </p>
      </div>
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
