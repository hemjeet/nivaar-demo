"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { INDIA_CITIES } from "@/lib/constants";
import type { PublicUserDTO } from "@/lib/types";
import { ChatDrawer } from "./ChatDrawer";

interface AppUser extends PublicUserDTO {
  phone?: string;
  email?: string | null;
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

  const [chatOpen, setChatOpen] = useState(false);
  const [chatThreadId, setChatThreadId] = useState<string | null>(null);

  const [authError, setAuthError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Login tab state (Email/Username/Mobile + Password)
  const [identifier, setIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register tab state (Email-first OTP verification on /verify)
  const [regName, setRegName] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regCity, setRegCity] = useState<string>("Delhi");
  const [regEndUser, setRegEndUser] = useState(false);
  const [regAgeConfirmed, setRegAgeConfirmed] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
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
    showToast("Signed out");
  }, [showToast]);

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
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setAuthError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: regName,
          username: regUsername,
          phone: regPhone,
          email: regEmail,
          password: regPassword,
          city: regCity,
          endUserOnly: regEndUser,
          ageConfirmed: regAgeConfirmed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Could not create account");
        return;
      }
      setUser(data.user);
      setAuthOpen(false);
      showToast("Account created! Verify your email to unlock posting & chat.");
      router.push("/verify");
    } finally {
      setSubmitting(false);
    }
  };

  const openChatDrawer = useCallback(
    async (threadId?: string, listingId?: string) => {
      if (!user) {
        openAuthModal("login");
        showToast("Sign in to message sellers");
        return;
      }
      if (threadId) {
        setChatThreadId(threadId);
        setChatOpen(true);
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
        setChatThreadId(data.threadId);
        setChatOpen(true);
        return;
      }
      setChatOpen(true);
    },
    [user, openAuthModal, showToast, router]
  );

  const closeChatDrawer = useCallback(() => setChatOpen(false), []);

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
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-xl bg-white shadow-2xl border border-[#E5E7EB]">
            {/* Header */}
            <div className="px-5 py-4 border-b border-[#F0F1F1] flex items-center justify-between sticky top-0 bg-white z-10">
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/nivaar-icon.png"
                  alt="Nivaar"
                  width={32}
                  height={32}
                  className="w-6 h-6 object-contain"
                />
                <h2 className="text-base font-bold text-[#141414]">
                  {authTab === "register"
                    ? "Create End-User Account"
                    : "Log in to Nivaar"}
                </h2>
              </div>
              <button
                onClick={() => setAuthOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F5F6F8] text-[#57585A]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="px-5 pt-4">
              <div className="grid grid-cols-2 p-1 rounded-lg bg-[#F0F1F1] text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("login");
                    setAuthError("");
                  }}
                  className={`py-2 rounded-md transition ${
                    authTab === "login"
                      ? "bg-white text-[#141414] shadow-xs"
                      : "text-[#57585A]"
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
                  className={`py-2 rounded-md transition ${
                    authTab === "register"
                      ? "bg-white text-[#141414] shadow-xs"
                      : "text-[#57585A]"
                  }`}
                >
                  Register
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {authTab === "register" ? (
                <form onSubmit={handleRegister} className="space-y-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-[#F5F6F8] text-[#57585A]">
                    No SMS OTP or Aadhaar needed — verify your{" "}
                    <strong className="text-[#141414]">email with a 6-digit code</strong>{" "}
                    on the next step to unlock posting &amp; chat.
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="space-y-1 block">
                      <span className="font-semibold text-[#2C2C2D]">Full Name *</span>
                      <input
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="Priya Gupta"
                        className="w-full px-3 py-2 rounded-md border border-[#D7D9DB] focus:outline-none focus:border-[#008F6F]"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="font-semibold text-[#2C2C2D]">Username *</span>
                      <input
                        required
                        value={regUsername}
                        onChange={(e) => setRegUsername(e.target.value.toLowerCase())}
                        placeholder="priya.noida"
                        className="w-full px-3 py-2 rounded-md border border-[#D7D9DB] focus:outline-none focus:border-[#008F6F]"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="space-y-1 block">
                      <span className="font-semibold text-[#2C2C2D]">
                        Mobile Number (no SMS OTP) *
                      </span>
                      <input
                        required
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="10-digit number"
                        className="w-full px-3 py-2 rounded-md border border-[#D7D9DB] focus:outline-none focus:border-[#008F6F]"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="font-semibold text-[#2C2C2D]">City *</span>
                      <select
                        value={regCity}
                        onChange={(e) => setRegCity(e.target.value)}
                        className="w-full px-3 py-2 rounded-md border border-[#D7D9DB] bg-white focus:outline-none focus:border-[#124B43]"
                      >
                        {INDIA_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="space-y-1 block">
                      <span className="font-semibold text-[#2C2C2D]">Email *</span>
                      <input
                        required
                        type="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="priya@example.com"
                        className="w-full px-3 py-2 rounded-md border border-[#D7D9DB] focus:outline-none focus:border-[#008F6F]"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="font-semibold text-[#2C2C2D]">Password *</span>
                      <input
                        required
                        type="password"
                        minLength={8}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Min 8 chars, letter + number"
                        className="w-full px-3 py-2 rounded-md border border-[#D7D9DB] focus:outline-none focus:border-[#008F6F]"
                      />
                    </label>
                  </div>

                  <label className="flex items-start gap-2 p-2.5 rounded-lg bg-[#E9F1EE] text-[#124B43] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={regEndUser}
                      onChange={(e) => setRegEndUser(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>
                      I confirm I am an <strong>individual end-user</strong>, not a
                      dealer, shop, or broker.
                    </span>
                  </label>

                  <label className="flex items-start gap-2 p-2.5 rounded-lg border border-[#E3E7DF] bg-[#F7F8F4] text-[#172522] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={regAgeConfirmed}
                      onChange={(e) => setRegAgeConfirmed(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>
                      I confirm I am <strong>18 years or older</strong> and will meet
                      only at safe public exchange zones.
                    </span>
                  </label>

                  {authError && (
                    <p className="text-xs font-medium text-rose-600 bg-rose-50 px-3 py-2 rounded-md">
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full brand-btn py-2.5 rounded-md text-xs font-bold"
                  >
                    {submitting
                      ? "Creating account..."
                      : "Create Account & Verify Email →"}
                  </button>

                  <p className="text-center text-[#73767C]">
                    Already have an account?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab("login");
                        setAuthError("");
                      }}
                      className="font-bold text-[#008F6F] hover:underline"
                    >
                      Log in
                    </button>
                  </p>
                </form>
              ) : (
                <>
                  <form onSubmit={handlePasswordLogin} className="space-y-3 text-xs">
                    <label className="space-y-1 block">
                      <span className="font-semibold text-[#2C2C2D]">
                        Username, Email, or Mobile
                      </span>
                      <input
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="e.g. priya.noida"
                        className="w-full px-3 py-2 rounded-md border border-[#D7D9DB] focus:outline-none focus:border-[#008F6F]"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="font-semibold text-[#2C2C2D]">Password</span>
                      <input
                        required
                        type="password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full px-3 py-2 rounded-md border border-[#D7D9DB] focus:outline-none focus:border-[#008F6F]"
                      />
                    </label>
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
                      <p className="text-xs font-medium text-rose-600 bg-rose-50 px-3 py-2 rounded-md">
                        {authError}
                      </p>
                    )}
                    {!forgotOpen && (
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full brand-btn py-2.5 rounded-md text-xs font-bold"
                      >
                        {submitting ? "Signing in..." : "Log in"}
                      </button>
                    )}
                  </form>

                  {forgotOpen && (
                    <div className="p-3.5 rounded-lg bg-[#F7F8F4] border border-[#E3E7DF] space-y-3 text-xs">
                      <div className="font-bold text-[#172522]">
                        Reset password via Email OTP
                      </div>

                      <form onSubmit={handleSendResetCode} className="space-y-2.5">
                        <label className="space-y-1 block">
                          <span className="font-semibold text-[#2C2C2D]">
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
                            className="w-full px-3 py-2 rounded-md border border-[#D7D9DB] bg-white focus:outline-none focus:border-[#124B43]"
                          />
                        </label>
                        <button
                          type="submit"
                          disabled={submitting || resetCooldown > 0}
                          className="w-full brand-outline py-2 rounded-md text-xs font-semibold"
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
                        <p className="text-[11px] text-[#124B43] bg-[#E9F1EE] px-2.5 py-2 rounded-md">
                          {resetNotice}
                        </p>
                      )}

                      {resetDemoCode && (
                        <div className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-2 rounded-md">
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
                            <span className="font-semibold text-[#2C2C2D]">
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
                              className="w-full px-3 py-2 rounded-md border border-[#D7D9DB] bg-white font-mono text-center tracking-[0.4em] focus:outline-none focus:border-[#124B43]"
                            />
                          </label>
                          <label className="space-y-1 block">
                            <span className="font-semibold text-[#2C2C2D]">
                              New Password *
                            </span>
                            <input
                              type="password"
                              required
                              minLength={8}
                              value={resetNewPassword}
                              onChange={(e) => setResetNewPassword(e.target.value)}
                              placeholder="Min 8 chars, letter + number"
                              className="w-full px-3 py-2 rounded-md border border-[#D7D9DB] bg-white focus:outline-none focus:border-[#124B43]"
                            />
                          </label>
                          <button
                            type="submit"
                            disabled={submitting || resetCode.length !== 6}
                            className="w-full brand-btn py-2.5 rounded-md text-xs font-bold"
                          >
                            {submitting ? "Updating..." : "Update Password"}
                          </button>
                        </form>
                      )}

                      {authError && (
                        <p className="text-xs font-medium text-rose-600 bg-rose-50 px-3 py-2 rounded-md">
                          {authError}
                        </p>
                      )}
                    </div>
                  )}

                  {DEMO_AUTH_ENABLED && (
                    <>
                      <div className="flex items-center gap-3 text-xs text-[#73767C] pt-1">
                        <div className="h-px flex-1 bg-[#F0F1F1]" />
                        <span>QUICK DEMO ACCOUNTS</span>
                        <div className="h-px flex-1 bg-[#F0F1F1]" />
                      </div>

                      <div className="space-y-1.5">
                        {DEMO_ACCOUNTS.map((acc) => (
                          <button
                            key={acc.username}
                            disabled={submitting}
                            onClick={() => loginDemo(acc.username)}
                            className="w-full px-3.5 py-2 rounded-lg border border-[#E5E7EB] hover:border-[#008F6F] hover:bg-[#EAF8F4]/60 text-left text-xs font-semibold text-[#141414] transition flex items-center justify-between"
                          >
                            <span>{acc.label}</span>
                            <span className="text-[#008F6F]">→</span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}

                  <p className="text-center text-xs text-[#73767C]">
                    New to Nivaar?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab("register");
                        setAuthError("");
                      }}
                      className="font-bold text-[#008F6F] hover:underline"
                    >
                      Register as an end-user
                    </button>
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <ChatDrawer
        open={chatOpen}
        initialThreadId={chatThreadId}
        onClose={closeChatDrawer}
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
