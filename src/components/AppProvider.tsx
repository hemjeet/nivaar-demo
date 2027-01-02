"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Eye,
  EyeOff,
  MailCheck,
  X,
} from "lucide-react";
import type { PublicUserDTO } from "@/lib/types";
import { normalizeDetectedCity } from "@/lib/constants";
import { ChatDrawer } from "./ChatDrawer";
import { CitySelect } from "./CitySelect";

interface AppUser extends PublicUserDTO {
  phone?: string | null;
  email?: string | null;
  endUserConfirmedAt?: string | null;
  age18ConfirmedAt?: string | null;
  termsAcceptedAt?: string | null;
  privacyAcceptedAt?: string | null;
  termsVersion?: string | null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function evaluatePassword(pw: string) {
  const hasLen = pw.length >= 8;
  const hasLetter = /[A-Za-z]/.test(pw);
  const hasNumber = /\d/.test(pw);
  const hasBonus = pw.length >= 12 || (/[^A-Za-z0-9]/.test(pw) && /[A-Z]/.test(pw));
  const score =
    (hasLen ? 1 : 0) +
    (hasLetter ? 1 : 0) +
    (hasNumber ? 1 : 0) +
    (hasLen && hasBonus ? 1 : 0);
  const label =
    pw.length === 0
      ? ""
      : score <= 1
        ? "Weak"
        : score === 2
          ? "Fair"
          : score === 3
            ? "Good"
            : "Strong";
  const barColor =
    score <= 1
      ? "bg-rose-500"
      : score === 2
        ? "bg-amber-500"
        : score === 3
          ? "bg-[#124B43]"
          : "bg-emerald-600";
  const textColor =
    score <= 1
      ? "text-rose-600"
      : score === 2
        ? "text-amber-700"
        : score === 3
          ? "text-[#124B43]"
          : "text-emerald-700";
  return { hasLen, hasLetter, hasNumber, hasBonus, score, label, barColor, textColor };
}

type AuthTab = "login" | "register";

interface AppContextValue {
  user: AppUser | null;
  authLoading: boolean;
  refreshUser: () => Promise<void>;
  openAuthModal: (tab?: AuthTab) => void;
  openChatDrawer: (threadId?: string, listingId?: string) => void;
  closeChatDrawer: () => void;
  showToast: (msg: string) => void;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}

const DEMO_AUTH_ENABLED = process.env.NEXT_PUBLIC_ENABLE_DEMO_AUTH === "true";

const DEMO_ACCOUNTS = [
  { username: "kabir.sethi", label: "Kabir Sethi · Delhi (Verified Demo)" },
  { username: "rohan.malhotra", label: "Rohan Malhotra · Gurugram (Verified Demo)" },
  { username: "aarav.lens", label: "Aarav Mehta · Gr. Noida (Unverified Demo)" },
];

export function AppProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AppUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<AuthTab>("login");
  const [toast, setToast] = useState<string | null>(null);

  const [openThreadIds, setOpenThreadIds] = useState<string[]>([]);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [chatFocusReq, setChatFocusReq] = useState<{
    threadId: string;
    seq: number;
  } | null>(null);

  const [authError, setAuthError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Login tab state (Email, or legacy username/mobile + Password)
  const [identifier, setIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPw, setShowLoginPw] = useState(false);

  // Register tab state (Minimal email-first signup; OTP verification on /verify)
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [showRegPw, setShowRegPw] = useState(false);
  const [regCity, setRegCity] = useState<string>("Delhi");
  const [regCustomCity, setRegCustomCity] = useState(false);
  const [regEndUser, setRegEndUser] = useState(false);
  const [regAgeConfirmed, setRegAgeConfirmed] = useState(false);
  const [regPoliciesAccepted, setRegPoliciesAccepted] = useState(false);
  const [regTouched, setRegTouched] = useState<Record<string, boolean>>({});
  const [regSubmitted, setRegSubmitted] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [showResetPw, setShowResetPw] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetCooldown, setResetCooldown] = useState(0);
  const [resetDemoCode, setResetDemoCode] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState("");

  useEffect(() => {
    if (resetCooldown <= 0) return;
    const t = setInterval(() => {
      setResetCooldown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [resetCooldown]);

  const handleSendResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setAuthError("");
    setResetNotice("");
    try {
      const res = await fetch("/api/auth/password-reset/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.retryAfterSec) setResetCooldown(Number(data.retryAfterSec));
        setAuthError(data.error || "Could not send reset code.");
        return;
      }
      setResetSent(true);
      setResetCode("");
      setResetCooldown(Number(data.cooldownSec || 60));
      setResetDemoCode(data.demoCode || null);
      setResetNotice(data.message || "If an account exists, a 6-digit reset code was sent.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setAuthError("");
    try {
      const res = await fetch("/api/auth/password-reset/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: resetEmail.trim(),
          code: resetCode.trim(),
          newPassword: resetNewPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Could not reset password.");
        return;
      }
      setIdentifier(resetEmail.trim());
      setLoginPassword("");
      setForgotOpen(false);
      setResetSent(false);
      setResetCode("");
      setResetNewPassword("");
      setResetDemoCode(null);
      setResetNotice("");
      showToast("Password updated! Log in with your new password.");
    } finally {
      setSubmitting(false);
    }
  };

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const openAuthModal = useCallback((tab: AuthTab = "login") => {
    setAuthError("");
    setAuthTab(tab);
    setAuthOpen(true);
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setOpenThreadIds([]);
    setInboxOpen(false);
    setChatFocusReq(null);
    showToast("Signed out");
  }, [showToast]);

  const autoDetectCityOnLogin = useCallback(async (fallbackCity?: string) => {
    if (typeof window === "undefined") return;
    // Never overwrite a user's saved or manually selected city (including "All India")
    try {
      if (window.localStorage.getItem("nivaar_city_manual") === "1") return;
      const existing = window.localStorage.getItem("nivaar_city");
      if (existing) return;
    } catch {
      return;
    }

    let resolved = "";
    try {
      const res = await fetch("/api/location/detect", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.city) resolved = normalizeDetectedCity(data.city);
      }
    } catch {
      // Non-blocking fallback below
    }

    if (!resolved && fallbackCity) {
      resolved = normalizeDetectedCity(fallbackCity);
    }
    if (!resolved) return;

    try {
      // Re-check in case user chose a city while request was in flight
      if (window.localStorage.getItem("nivaar_city_manual") === "1") return;
      window.localStorage.setItem("nivaar_city", resolved);
      window.dispatchEvent(
        new CustomEvent("nivaar:city-auto", { detail: resolved })
      );
    } catch {}
  }, []);

  const loginDemo = async (username: string) => {
    setSubmitting(true);
    setAuthError("");
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Sign in failed");
        return;
      }
      setUser(data.user);
      setAuthOpen(false);
      showToast(`Signed in as ${data.user.name.split(" ")[0]}`);
      void autoDetectCityOnLogin(data.user.city);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setAuthError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Login failed");
        return;
      }
      setUser(data.user);
      setAuthOpen(false);
      showToast(`Welcome back, ${data.user.name.split(" ")[0]}!`);
      void autoDetectCityOnLogin(data.user.city);
    } finally {
      setSubmitting(false);
    }
  };

  const pwStrength = evaluatePassword(regPassword);
  const nameError =
    regName.trim().length < 2 ? "Enter your full name (at least 2 characters)." : "";
  const cityError = !regCity.trim() ? "Select your city." : "";
  const emailError = !regEmail.trim()
    ? "Enter your email address."
    : !EMAIL_RE.test(regEmail.trim())
      ? "Enter a valid email address."
      : "";
  const passwordError = !regPassword
    ? "Create a password."
    : !pwStrength.hasLen
      ? "Use at least 8 characters."
      : !pwStrength.hasLetter || !pwStrength.hasNumber
        ? "Include at least one letter and one number."
        : "";

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegSubmitted(true);
    setAuthError("");
    if (nameError || cityError || emailError || passwordError) {
      setAuthError("Please fix the highlighted fields above.");
      return;
    }
    if (!regEndUser) {
      setAuthError("Confirm you are an individual end-user, not a dealer or broker.");
      return;
    }
    if (!regAgeConfirmed) {
      setAuthError("You must confirm you are 18 years or older to join Nivaar.");
      return;
    }
    if (!regPoliciesAccepted) {
      setAuthError("Please accept the Terms of Service and Privacy Policy.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: regName.trim(),
          email: regEmail.trim(),
          password: regPassword,
          city: regCity,
          endUserOnly: regEndUser,
          ageConfirmed: regAgeConfirmed,
          termsAccepted: regPoliciesAccepted,
          privacyAccepted: regPoliciesAccepted,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Could not create account");
        return;
      }
      setUser(data.user);
      setAuthOpen(false);
      setRegSubmitted(false);
      setRegTouched({});
      setRegPassword("");
      setShowRegPw(false);
      showToast("Account created! Enter the 6-digit code sent to your email.");
      router.push("/verify");
    } finally {
      setSubmitting(false);
    }
  };

  const openThreadWindow = useCallback((threadId: string) => {
    setOpenThreadIds((prev) => [
      ...prev.filter((id) => id !== threadId),
      threadId,
    ]);
    setChatFocusReq((prev) => ({ threadId, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  const closeThreadWindow = useCallback((threadId: string) => {
    setOpenThreadIds((prev) => prev.filter((id) => id !== threadId));
  }, []);

  const closeInboxWindow = useCallback(() => setInboxOpen(false), []);

  const openChatDrawer = useCallback(
    async (threadId?: string, listingId?: string) => {
      if (!user) {
        openAuthModal("login");
        showToast("Sign in to message sellers");
        return;
      }
      if (threadId) {
        openThreadWindow(threadId);
        return;
      }
      if (listingId) {
        const res = await fetch("/api/chats", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ listingId }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || "Could not open chat");
          if (
            data.code === "EMAIL_VERIFICATION_REQUIRED" ||
            data.code === "AADHAAR_REQUIRED"
          ) {
            router.push("/verify");
          }
          return;
        }
        openThreadWindow(data.threadId);
        return;
      }
      setInboxOpen((v) => !v);
    },
    [user, openAuthModal, openThreadWindow, showToast, router]
  );

  const closeChatDrawer = useCallback(() => {
    setOpenThreadIds([]);
    setInboxOpen(false);
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        refreshUser,
        openAuthModal,
        openChatDrawer,
        closeChatDrawer,
        showToast,
        logout,
      }}
    >
      {children}

      {authOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#172522]/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={
            authTab === "register"
              ? "Create Nivaar Marketplace Account"
              : "Log in to Nivaar Marketplace"
          }
        >
          <div className="w-full max-w-[440px] max-h-[92vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-[#E3E7DF]">
            {/* Header */}
            <div className="px-5 py-4 border-b border-[#EFF2EB] flex items-center justify-between sticky top-0 bg-white z-10">
              <div className="flex items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/nivaar-icon.png"
                  alt="Nivaar Marketplace"
                  width={32}
                  height={32}
                  className="w-6 h-6 object-contain"
                />
                <h2 className="font-heading text-[16px] font-bold text-[#172522]">
                  {authTab === "register"
                    ? "Create Account"
                    : "Log in to Nivaar"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAuthOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#EFF2EB] text-[#53615D] transition"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="px-5 pt-4">
              <div className="grid grid-cols-2 p-1 rounded-[10px] bg-[#EFF2EB] text-[13px] font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("login");
                    setAuthError("");
                  }}
                  className={`py-2 rounded-[8px] transition ${
                    authTab === "login"
                      ? "bg-white text-[#172522] shadow-xs"
                      : "text-[#53615D] hover:text-[#172522]"
                  }`}
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("register");
                    setAuthError("");
                  }}
                  className={`py-2 rounded-[8px] transition ${
                    authTab === "register"
                      ? "bg-white text-[#172522] shadow-xs"
                      : "text-[#53615D] hover:text-[#172522]"
                  }`}
                >
                  Register
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {authTab === "register" ? (
                <form onSubmit={handleRegister} noValidate className="space-y-3.5 text-[13px]">
                  <div className="p-3 rounded-[10px] bg-[#E9F1EE] border border-[#124B43]/15 text-[#124B43] text-[12px] flex items-start gap-2 leading-relaxed">
                    <MailCheck className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      We&apos;ll send a <strong>6-digit verification code</strong> to your
                      email on the next step to unlock posting and chat.
                    </span>
                  </div>

                  {/* Full Name */}
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#172522]">
                      Full Name <span className="text-rose-600">*</span>
                    </span>
                    <input
                      required
                      autoComplete="name"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      onBlur={() => setRegTouched((t) => ({ ...t, name: true }))}
                      placeholder="Priya Gupta"
                      aria-invalid={Boolean((regTouched.name || regSubmitted) && nameError)}
                      className={`input-field ${
                        (regTouched.name || regSubmitted) && nameError
                          ? "border-rose-400 focus:border-rose-500"
                          : ""
                      }`}
                    />
                    {(regTouched.name || regSubmitted) && nameError && (
                      <p className="text-[11px] font-medium text-rose-600">{nameError}</p>
                    )}
                  </label>

                  {/* City */}
                  <div className="space-y-1">
                    {regCustomCity ? (
                      <div className="space-y-1">
                        <span className="font-semibold text-[#172522] block text-[13px]">
                          City <span className="text-rose-600">*</span>
                        </span>
                        <div className="flex gap-1.5">
                          <input
                            required
                            value={regCity}
                            onChange={(e) => setRegCity(e.target.value)}
                            onBlur={() => setRegTouched((t) => ({ ...t, city: true }))}
                            placeholder="Enter your city or town"
                            aria-invalid={Boolean((regTouched.city || regSubmitted) && cityError)}
                            className={`input-field ${
                              (regTouched.city || regSubmitted) && cityError
                                ? "border-rose-400 focus:border-rose-500"
                                : ""
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setRegCustomCity(false);
                              setRegCity("Delhi");
                            }}
                            className="px-2.5 rounded-[10px] border border-[#CFD6CC] text-[12px] text-[#53615D] hover:bg-[#F7F8F4] shrink-0"
                          >
                            List
                          </button>
                        </div>
                      </div>
                    ) : (
                      <CitySelect
                        label="City"
                        required
                        value={regCity}
                        onChange={(nextCity) => {
                          setRegCity(nextCity);
                          setRegTouched((t) => ({ ...t, city: true }));
                        }}
                        onSelectOther={() => {
                          setRegCustomCity(true);
                          setRegCity("");
                        }}
                        otherLabel="Other city not listed"
                        error={Boolean((regTouched.city || regSubmitted) && cityError)}
                      />
                    )}
                    {(regTouched.city || regSubmitted) && cityError && (
                      <p className="text-[11px] font-medium text-rose-600">{cityError}</p>
                    )}
                  </div>

                  {/* Email */}
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#172522]">
                      Email Address <span className="text-rose-600">*</span>
                    </span>
                    <input
                      required
                      type="email"
                      autoComplete="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      onBlur={() => setRegTouched((t) => ({ ...t, email: true }))}
                      placeholder="priya@example.com"
                      aria-invalid={Boolean((regTouched.email || regSubmitted) && emailError)}
                      className={`input-field ${
                        (regTouched.email || regSubmitted) && emailError
                          ? "border-rose-400 focus:border-rose-500"
                          : ""
                      }`}
                    />
                    {(regTouched.email || regSubmitted) && emailError && (
                      <p className="text-[11px] font-medium text-rose-600">{emailError}</p>
                    )}
                  </label>

                  {/* Password with Visibility Toggle & Strength Meter */}
                  <div className="space-y-1.5">
                    <label htmlFor="reg-password" className="font-semibold text-[#172522] block">
                      Password <span className="text-rose-600">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="reg-password"
                        required
                        type={showRegPw ? "text" : "password"}
                        autoComplete="new-password"
                        minLength={8}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        onBlur={() => setRegTouched((t) => ({ ...t, password: true }))}
                        placeholder="Min 8 chars, letter + number"
                        aria-invalid={Boolean(
                          (regTouched.password || regSubmitted) && passwordError
                        )}
                        className={`input-field pr-10 ${
                          (regTouched.password || regSubmitted) && passwordError
                            ? "border-rose-400 focus:border-rose-500"
                            : ""
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPw((v) => !v)}
                        aria-label={showRegPw ? "Hide password" : "Show password"}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#53615D] hover:text-[#172522]"
                      >
                        {showRegPw ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    {regPassword.length > 0 && (
                      <div className="space-y-1.5 pt-0.5">
                        <div className="flex items-center gap-1.5">
                          <div className="grid grid-cols-4 gap-1 flex-1">
                            {[1, 2, 3, 4].map((lvl) => (
                              <div
                                key={lvl}
                                className={`h-1.5 rounded-full transition-colors ${
                                  pwStrength.score >= lvl
                                    ? pwStrength.barColor
                                    : "bg-[#E3E7DF]"
                                }`}
                              />
                            ))}
                          </div>
                          <span
                            className={`text-[11px] font-semibold w-11 text-right ${pwStrength.textColor}`}
                          >
                            {pwStrength.label}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                          {[
                            { ok: pwStrength.hasLen, text: "8+ characters" },
                            { ok: pwStrength.hasLetter, text: "Letter" },
                            { ok: pwStrength.hasNumber, text: "Number" },
                          ].map((rule) => (
                            <span
                              key={rule.text}
                              className={`inline-flex items-center gap-1 ${
                                rule.ok
                                  ? "text-[#124B43] font-medium"
                                  : "text-[#667570]"
                              }`}
                            >
                              <Check
                                className={`w-3 h-3 ${
                                  rule.ok ? "opacity-100" : "opacity-30"
                                }`}
                              />
                              {rule.text}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {(regTouched.password || regSubmitted) && passwordError && (
                      <p className="text-[11px] font-medium text-rose-600">{passwordError}</p>
                    )}
                  </div>

                  {/* Mandatory Eligibility & Policy Declarations */}
                  <div className="space-y-2 pt-1 text-[12px]">
                    <label className="flex items-start gap-2.5 p-2.5 rounded-[10px] bg-[#E9F1EE]/75 border border-[#124B43]/15 text-[#124B43] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={regEndUser}
                        onChange={(e) => setRegEndUser(e.target.checked)}
                        className="mt-0.5 accent-[#124B43]"
                      />
                      <span>
                        I confirm I am an <strong>individual end-user</strong>, not a
                        dealer, shop, or broker.
                      </span>
                    </label>

                    <label className="flex items-start gap-2.5 p-2.5 rounded-[10px] bg-[#F7F8F4] border border-[#E3E7DF] text-[#172522] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={regAgeConfirmed}
                        onChange={(e) => setRegAgeConfirmed(e.target.checked)}
                        className="mt-0.5 accent-[#124B43]"
                      />
                      <span>
                        I confirm I am <strong>18 years or older</strong>.
                      </span>
                    </label>

                    <label className="flex items-start gap-2.5 p-2.5 rounded-[10px] bg-white border border-[#E3E7DF] text-[#4B5C57] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={regPoliciesAccepted}
                        onChange={(e) => setRegPoliciesAccepted(e.target.checked)}
                        className="mt-0.5 accent-[#124B43]"
                      />
                      <span>
                        I agree to Nivaar&apos;s{" "}
                        <a
                          href="/terms"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[#124B43] underline underline-offset-2"
                        >
                          Terms of Service
                        </a>{" "}
                        and{" "}
                        <a
                          href="/privacy"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[#124B43] underline underline-offset-2"
                        >
                          Privacy Policy
                        </a>
                        .
                      </span>
                    </label>
                  </div>

                  {authError && (
                    <p
                      role="alert"
                      className="text-[12px] font-medium text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-[10px]"
                    >
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full brand-btn py-2.5 rounded-[10px] text-[14px] font-semibold"
                  >
                    {submitting
                      ? "Creating account..."
                      : "Create Account & Verify Email →"}
                  </button>

                  <p className="text-center text-[12px] text-[#53615D]">
                    Already have an account?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab("login");
                        setAuthError("");
                      }}
                      className="font-semibold text-[#124B43] hover:underline"
                    >
                      Log in
                    </button>
                  </p>
                </form>
              ) : (
                <>
                  <form onSubmit={handlePasswordLogin} className="space-y-3 text-[13px]">
                    <label className="space-y-1 block">
                      <span className="font-semibold text-[#172522]">
                        Email address
                      </span>
                      <input
                        required
                        autoComplete="username"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="you@example.com"
                        className="input-field"
                      />
                      <span className="text-[11px] text-[#667570]">
                        Existing accounts can also sign in with username or mobile.
                      </span>
                    </label>
                    <div className="space-y-1">
                      <label htmlFor="login-password" className="font-semibold text-[#172522] block">
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="login-password"
                          required
                          autoComplete="current-password"
                          type={showLoginPw ? "text" : "password"}
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="Enter password"
                          className="input-field pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPw((v) => !v)}
                          aria-label={showLoginPw ? "Hide password" : "Show password"}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#53615D] hover:text-[#172522]"
                        >
                          {showLoginPw ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[12px]">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthError("");
                          setResetNotice("");
                          setResetDemoCode(null);
                          if (!forgotOpen && identifier.includes("@")) {
                            setResetEmail(identifier.trim());
                          }
                          setForgotOpen((v) => !v);
                        }}
                        className="font-medium text-[#124B43] hover:underline"
                      >
                        {forgotOpen ? "Hide password reset" : "Forgot password?"}
                      </button>
                    </div>
                    {authError && !forgotOpen && (
                      <p
                        role="alert"
                        className="text-[12px] font-medium text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-[10px]"
                      >
                        {authError}
                      </p>
                    )}
                    {!forgotOpen && (
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full brand-btn py-2.5 rounded-[10px] text-[14px] font-semibold"
                      >
                        {submitting ? "Signing in..." : "Log in"}
                      </button>
                    )}
                  </form>

                  {forgotOpen && (
                    <div className="p-3.5 rounded-[12px] bg-[#F7F8F4] border border-[#E3E7DF] space-y-3 text-[12px]">
                      <div className="font-semibold text-[#172522]">
                        Reset password via Email OTP
                      </div>

                      <form onSubmit={handleSendResetCode} className="space-y-2.5">
                        <label className="space-y-1 block">
                          <span className="font-semibold text-[#172522]">
                            Registered Email *
                          </span>
                          <input
                            type="email"
                            required
                            value={resetEmail}
                            onChange={(e) => {
                              setResetEmail(e.target.value);
                              if (resetSent) {
                                setResetSent(false);
                                setResetDemoCode(null);
                              }
                            }}
                            placeholder="you@example.com"
                            className="input-field bg-white"
                          />
                        </label>
                        <button
                          type="submit"
                          disabled={submitting || resetCooldown > 0}
                          className="w-full brand-outline py-2 rounded-[10px] text-[12px] font-semibold"
                        >
                          {submitting && !resetSent
                            ? "Sending code..."
                            : resetCooldown > 0
                              ? `Resend code in ${resetCooldown}s`
                              : resetSent
                                ? "Resend 6-digit Reset Code"
                                : "Send 6-digit Reset Code"}
                        </button>
                      </form>

                      {resetNotice && (
                        <p className="text-[11px] text-[#124B43] bg-[#E9F1EE] px-2.5 py-2 rounded-[8px]">
                          {resetNotice}
                        </p>
                      )}

                      {resetDemoCode && (
                        <div className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-2 rounded-[8px]">
                          Simulated reset code (demo/dev only):{" "}
                          <strong className="font-mono tracking-widest">
                            {resetDemoCode}
                          </strong>
                        </div>
                      )}

                      {resetSent && (
                        <form
                          onSubmit={handleConfirmReset}
                          className="space-y-2.5 pt-2 border-t border-[#E3E7DF]"
                        >
                          <label className="space-y-1 block">
                            <span className="font-semibold text-[#172522]">
                              6-digit Reset Code *
                            </span>
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]{6}"
                              maxLength={6}
                              required
                              value={resetCode}
                              onChange={(e) =>
                                setResetCode(e.target.value.replace(/\D/g, ""))
                              }
                              placeholder="••••••"
                              className="input-field bg-white font-mono text-center tracking-[0.4em]"
                            />
                          </label>
                          <div className="space-y-1">
                            <label
                              htmlFor="reset-new-password"
                              className="font-semibold text-[#172522] block"
                            >
                              New Password *
                            </label>
                            <div className="relative">
                              <input
                                id="reset-new-password"
                                type={showResetPw ? "text" : "password"}
                                required
                                minLength={8}
                                value={resetNewPassword}
                                onChange={(e) => setResetNewPassword(e.target.value)}
                                placeholder="Min 8 chars, letter + number"
                                className="input-field bg-white pr-10"
                              />
                              <button
                                type="button"
                                onClick={() => setShowResetPw((v) => !v)}
                                aria-label={showResetPw ? "Hide password" : "Show password"}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#53615D] hover:text-[#172522]"
                              >
                                {showResetPw ? (
                                  <EyeOff className="w-4 h-4" />
                                ) : (
                                  <Eye className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          </div>
                          <button
                            type="submit"
                            disabled={submitting || resetCode.length !== 6}
                            className="w-full brand-btn py-2.5 rounded-[10px] text-[13px] font-semibold"
                          >
                            {submitting ? "Updating..." : "Update Password"}
                          </button>
                        </form>
                      )}

                      {authError && (
                        <p
                          role="alert"
                          className="text-[12px] font-medium text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-[10px]"
                        >
                          {authError}
                        </p>
                      )}
                    </div>
                  )}

                  {DEMO_AUTH_ENABLED && (
                    <>
                      <div className="flex items-center gap-3 text-[11px] text-[#667570] pt-1">
                        <div className="h-px flex-1 bg-[#E3E7DF]" />
                        <span>QUICK DEMO ACCOUNTS</span>
                        <div className="h-px flex-1 bg-[#E3E7DF]" />
                      </div>

                      <div className="space-y-1.5">
                        {DEMO_ACCOUNTS.map((acc) => (
                          <button
                            key={acc.username}
                            disabled={submitting}
                            onClick={() => loginDemo(acc.username)}
                            className="w-full px-3.5 py-2 rounded-[10px] border border-[#E3E7DF] hover:border-[#124B43] hover:bg-[#E9F1EE]/60 text-left text-[12px] font-semibold text-[#172522] transition flex items-center justify-between"
                          >
                            <span>{acc.label}</span>
                            <span className="text-[#124B43]">→</span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}

                  <p className="text-center text-[12px] text-[#53615D]">
                    New to Nivaar?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab("register");
                        setAuthError("");
                      }}
                      className="font-semibold text-[#124B43] hover:underline"
                    >
                      Create an account
                    </button>
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <ChatDrawer
        openThreadIds={openThreadIds}
        inboxOpen={inboxOpen}
        focusRequest={chatFocusReq}
        onOpenThread={openThreadWindow}
        onCloseThread={closeThreadWindow}
        onCloseInbox={closeInboxWindow}
        onOpenInbox={() => setInboxOpen(true)}
      />

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] bg-[#141414] text-white text-xs font-medium px-4 py-2.5 rounded-md shadow-xl flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#34D399]" />
          <span>{toast}</span>
        </div>
      )}
    </AppContext.Provider>
  );
}
