"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, X } from "lucide-react";
import type { ConfirmationResult } from "firebase/auth";
import {
  confirmFirebasePhoneOtp,
  sendFirebasePhoneOtp,
} from "@/lib/firebaseClient";
import { NCR_CITIES } from "@/lib/constants";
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

const DEMO_ACCOUNTS = [
  { username: "kabir.sethi", label: "Kabir Sethi · Delhi (Aadhaar Verified · Admin)" },
  { username: "rohan.malhotra", label: "Rohan Malhotra · Gurugram (Aadhaar Verified)" },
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

  // Shared error / loading state
  const [authError, setAuthError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Login tab state (Password or Phone OTP)
  const [loginMode, setLoginMode] = useState<"password" | "otp">("password");
  const [identifier, setIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [otpProvider, setOtpProvider] = useState<"firebase" | "msg91" | "2factor" | "demo">("demo");
  const [firebaseConfirmLogin, setFirebaseConfirmLogin] = useState<ConfirmationResult | null>(null);
  const [firebaseConfirmReg, setFirebaseConfirmReg] = useState<ConfirmationResult | null>(null);
  const [loginPhone, setLoginPhone] = useState("");
  const [loginOtp, setLoginOtp] = useState("");
  const [loginSessionId, setLoginSessionId] = useState<string | undefined>(undefined);
  const [loginOtpSent, setLoginOtpSent] = useState(false);
  const [loginOtpMsg, setLoginOtpMsg] = useState("");

  // Register tab state
  const [regName, setRegName] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regCity, setRegCity] = useState<(typeof NCR_CITIES)[number]>("Delhi");
  const [regOtp, setRegOtp] = useState("");
  const [regSessionId, setRegSessionId] = useState<string | undefined>(undefined);
  const [regOtpSent, setRegOtpSent] = useState(false);
  const [regOtpMsg, setRegOtpMsg] = useState("");
  const [regEndUser, setRegEndUser] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);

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
    fetch("/api/auth/providers", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.otpProvider) setOtpProvider(d.otpProvider);
      })
      .catch(() => {});
  }, [refreshUser]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = setTimeout(() => setOtpCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [otpCooldown]);

  const sendOtpFor = async (target: "login" | "register") => {
    const phone = target === "login" ? loginPhone : regPhone;
    setSendingOtp(true);
    setAuthError("");
    try {
      // Live Firebase Phone Auth (no TRAI DLT paperwork required!)
      if (otpProvider === "firebase") {
        const containerId =
          target === "login"
            ? "firebase-recaptcha-login"
            : "firebase-recaptcha-register";
        const confirmation = await sendFirebasePhoneOtp(phone, containerId);
        setOtpCooldown(30);
        if (target === "login") {
          setFirebaseConfirmLogin(confirmation);
          setLoginOtpSent(true);
          setLoginOtpMsg(`SMS OTP sent via Firebase to +91 ${phone.replace(/\D/g, "").slice(-10)}.`);
        } else {
          setFirebaseConfirmReg(confirmation);
          setRegOtpSent(true);
          setRegOtpMsg(`SMS OTP sent via Firebase to +91 ${phone.replace(/\D/g, "").slice(-10)}.`);
        }
        showToast("SMS OTP sent!");
        return;
      }

      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Could not send OTP");
        return;
      }
      setOtpCooldown(30);
      if (target === "login") {
        setLoginSessionId(data.sessionId);
        setLoginOtpSent(true);
        setLoginOtpMsg(data.message);
        if (data.mode === "demo") setLoginOtp("123456");
      } else {
        setRegSessionId(data.sessionId);
        setRegOtpSent(true);
        setRegOtpMsg(data.message);
        if (data.mode === "demo") setRegOtp("123456");
      }
      showToast(data.mode === "demo" ? "Demo OTP ready: 123456" : "SMS OTP sent!");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Could not send OTP");
    } finally {
      setSendingOtp(false);
    }
  };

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

  const handleOtpLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setAuthError("");
    try {
      if (otpProvider === "firebase") {
        if (!firebaseConfirmLogin) {
          setAuthError("Please click Send OTP first.");
          return;
        }
        const idToken = await confirmFirebasePhoneOtp(firebaseConfirmLogin, loginOtp);
        const res = await fetch("/api/auth/firebase", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken, mode: "login" }),
        });
        const data = await res.json();
        if (!res.ok) {
          setAuthError(data.error || "Firebase verification failed");
          return;
        }
        setUser(data.user);
        setAuthOpen(false);
        showToast("Phone verified & signed in!");
        return;
      }

      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: loginPhone,
          otp: loginOtp,
          sessionId: loginSessionId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "OTP verification failed");
        return;
      }
      setUser(data.user);
      setAuthOpen(false);
      showToast("Phone verified & signed in!");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Invalid OTP");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setAuthError("");
    try {
      if (otpProvider === "firebase") {
        if (!firebaseConfirmReg) {
          setAuthError("Please click Send OTP first.");
          return;
        }
        const idToken = await confirmFirebasePhoneOtp(firebaseConfirmReg, regOtp);
        const res = await fetch("/api/auth/firebase", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            idToken,
            mode: "register",
            name: regName,
            username: regUsername,
            email: regEmail,
            password: regPassword,
            city: regCity,
            endUserOnly: regEndUser,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setAuthError(data.error || "Could not create account");
          return;
        }
        setUser(data.user);
        setAuthOpen(false);
        showToast("Account created! Complete Aadhaar verification to post.");
        router.push("/verify");
        return;
      }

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
          otp: regOtp,
          sessionId: regSessionId,
          endUserOnly: regEndUser,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Could not create account");
        return;
      }
      setUser(data.user);
      setAuthOpen(false);
      showToast("Account created! Complete Aadhaar verification to post.");
      router.push("/verify");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "OTP verification failed");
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
          if (data.code === "AADHAAR_REQUIRED") {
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
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-[#F0F1F1] flex items-center justify-between sticky top-0 bg-white z-10">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#008F6F]" />
                <h2 className="text-base font-bold text-[#141414]">
                  {authTab === "register" ? "Create End-User Account" : "Log in to Nivaar NCR"}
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

            {/* Log in | Register Tabs */}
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
                      <span className="font-semibold text-[#2C2C2D]">NCR City *</span>
                      <select
                        value={regCity}
                        onChange={(e) => setRegCity(e.target.value as (typeof NCR_CITIES)[number])}
                        className="w-full px-3 py-2 rounded-md border border-[#D7D9DB] bg-white focus:outline-none focus:border-[#008F6F]"
                      >
                        {NCR_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1 block">
                      <span className="font-semibold text-[#2C2C2D]">Email (optional)</span>
                      <input
                        type="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="priya@example.com"
                        className="w-full px-3 py-2 rounded-md border border-[#D7D9DB] focus:outline-none focus:border-[#008F6F]"
                      />
                    </label>
                  </div>

                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#2C2C2D]">
                      Mobile (+91) *{" "}
                      <span className="text-[#73767C] font-normal">
                        ({otpProvider === "demo" ? "Demo OTP" : `Live ${otpProvider}`})
                      </span>
                    </span>
                    <div className="flex gap-2">
                      <input
                        required
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="10-digit number"
                        className="flex-1 px-3 py-2 rounded-md border border-[#D7D9DB] focus:outline-none focus:border-[#008F6F]"
                      />
                      <button
                        type="button"
                        disabled={sendingOtp || otpCooldown > 0}
                        onClick={() => sendOtpFor("register")}
                        className="brand-outline px-3 py-2 rounded-md font-bold whitespace-nowrap disabled:opacity-50"
                      >
                        {sendingOtp
                          ? "Sending..."
                          : otpCooldown > 0
                            ? `${otpCooldown}s`
                            : regOtpSent
                              ? "Resend"
                              : "Send OTP"}
                      </button>
                    </div>
                  </label>

                  {otpProvider === "firebase" && (
                    <div id="firebase-recaptcha-register" className="min-h-[78px] flex items-center" />
                  )}

                  {regOtpMsg && (
                    <div className="px-3 py-2 rounded-md bg-[#EAF8F4] text-[#00664F] font-medium">
                      {regOtpMsg}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="space-y-1 block">
                      <span className="font-semibold text-[#2C2C2D]">Password *</span>
                      <input
                        required
                        type="password"
                        minLength={6}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Min 6 characters"
                        className="w-full px-3 py-2 rounded-md border border-[#D7D9DB] focus:outline-none focus:border-[#008F6F]"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="font-semibold text-[#2C2C2D]">
                        OTP *{" "}
                        {otpProvider === "demo" && (
                          <code className="text-[#008F6F]">(123456)</code>
                        )}
                      </span>
                      <input
                        required
                        value={regOtp}
                        onChange={(e) => setRegOtp(e.target.value)}
                        maxLength={6}
                        placeholder="6-digit OTP"
                        className="w-full px-3 py-2 rounded-md border border-[#D7D9DB] font-mono tracking-widest focus:outline-none focus:border-[#008F6F]"
                      />
                    </label>
                  </div>

                  <label className="flex items-start gap-2 p-2.5 rounded-lg bg-[#EAF8F4] text-[#00664F] cursor-pointer">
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
                    {submitting ? "Creating account..." : "Create Account & Verify Aadhaar →"}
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
                  {/* Password / OTP mode toggle */}
                  <div className="flex gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setLoginMode("password")}
                      className={`px-3 py-1 rounded-full border font-semibold ${
                        loginMode === "password"
                          ? "border-[#008F6F] brand-pill"
                          : "border-[#E5E7EB] text-[#57585A]"
                      }`}
                    >
                      Password
                    </button>
                    <button
                      type="button"
                      onClick={() => setLoginMode("otp")}
                      className={`px-3 py-1 rounded-full border font-semibold ${
                        loginMode === "otp"
                          ? "border-[#008F6F] brand-pill"
                          : "border-[#E5E7EB] text-[#57585A]"
                      }`}
                    >
                      Phone OTP (Demo)
                    </button>
                  </div>

                  {loginMode === "password" ? (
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
                        {submitting ? "Signing in..." : "Log in"}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleOtpLogin} className="space-y-3 text-xs">
                      <label className="space-y-1 block">
                        <span className="font-semibold text-[#2C2C2D]">
                          Mobile (+91){" "}
                          <span className="text-[#73767C] font-normal">
                            ({otpProvider === "demo" ? "Demo mode" : `Live ${otpProvider}`})
                          </span>
                        </span>
                        <div className="flex gap-2">
                          <input
                            required
                            value={loginPhone}
                            onChange={(e) => setLoginPhone(e.target.value)}
                            placeholder="10-digit number"
                            className="flex-1 px-3 py-2 rounded-md border border-[#D7D9DB]"
                          />
                          <button
                            type="button"
                            disabled={sendingOtp || otpCooldown > 0}
                            onClick={() => sendOtpFor("login")}
                            className="brand-outline px-3 py-2 rounded-md font-bold whitespace-nowrap disabled:opacity-50"
                          >
                            {sendingOtp
                              ? "Sending..."
                              : otpCooldown > 0
                                ? `${otpCooldown}s`
                                : loginOtpSent
                                  ? "Resend"
                                  : "Send OTP"}
                          </button>
                        </div>
                      </label>
                      {otpProvider === "firebase" && (
                        <div id="firebase-recaptcha-login" className="min-h-[78px] flex items-center" />
                      )}
                      {loginOtpMsg && (
                        <div className="px-3 py-2 rounded-md bg-[#EAF8F4] text-[#00664F] font-medium">
                          {loginOtpMsg}
                        </div>
                      )}
                      {loginOtpSent && (
                        <label className="space-y-1 block">
                          <span className="font-semibold text-[#2C2C2D]">
                            Enter 6-digit OTP{" "}
                            {otpProvider === "demo" && (
                              <code className="text-[#008F6F]">(123456)</code>
                            )}
                          </span>
                          <input
                            required
                            value={loginOtp}
                            onChange={(e) => setLoginOtp(e.target.value)}
                            maxLength={6}
                            placeholder="6-digit OTP"
                            className="w-full px-3 py-2 rounded-md border border-[#D7D9DB] font-mono tracking-widest"
                          />
                        </label>
                      )}
                      {authError && (
                        <p className="text-xs font-medium text-rose-600 bg-rose-50 px-3 py-2 rounded-md">
                          {authError}
                        </p>
                      )}
                      <button
                        type="submit"
                        disabled={submitting || !loginOtpSent}
                        className="w-full brand-btn py-2.5 rounded-md text-xs font-bold"
                      >
                        {submitting ? "Verifying..." : "Verify OTP & Log in"}
                      </button>
                    </form>
                  )}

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

                  <p className="text-center text-xs text-[#73767C]">
                    New to Nivaar NCR?{" "}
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
