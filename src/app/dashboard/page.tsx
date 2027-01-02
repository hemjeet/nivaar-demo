"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpCircle,
  Camera,
  Eye,
  EyeOff,
  FileText,
  Heart,
  Lock,
  LogOut,
  MailCheck,
  MessageCircle,
  Package,
  Plus,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { formatINR, timeAgo } from "@/lib/constants";
import type { ListingDTO, ThreadDTO, VerticalDTO } from "@/lib/types";
import { useApp } from "@/components/AppProvider";
import { ReconsentBanner } from "@/components/ReconsentBanner";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  if (local.length <= 2) return `${local[0]}***@${domain}`;
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const { user, authLoading, openAuthModal, openChatDrawer, logout, showToast } =
    useApp();

  const [tab, setTab] = useState<"listings" | "saved" | "chats">(
    searchParams.get("tab") === "saved" ? "saved" : "listings"
  );
  const [myListings, setMyListings] = useState<ListingDTO[]>([]);
  const [savedListings, setSavedListings] = useState<ListingDTO[]>([]);
  const [threads, setThreads] = useState<ThreadDTO[]>([]);
  const [verticals, setVerticals] = useState<VerticalDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [showEmail, setShowEmail] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError("");
    try {
      const [mRes, sRes, cRes, cfgRes] = await Promise.all([
        fetch("/api/listings?mine=true", { cache: "no-store" }),
        fetch("/api/listings?saved=true", { cache: "no-store" }),
        fetch("/api/chats", { cache: "no-store" }),
        fetch("/api/config/marketplace", { cache: "no-store" }),
      ]);
      if (!mRes.ok || !sRes.ok || !cRes.ok) {
        setLoadError("Could not refresh all dashboard data. Please retry.");
      }
      if (mRes.ok) setMyListings((await mRes.json()).listings || []);
      if (sRes.ok) setSavedListings((await sRes.json()).listings || []);
      if (cRes.ok) setThreads((await cRes.json()).threads || []);
      if (cfgRes.ok) {
        const cfg = await cfgRes.json();
        if (Array.isArray(cfg.verticals)) setVerticals(cfg.verticals);
      }
    } catch {
      setLoadError("Network error while loading your dashboard.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const updateListing = async (
    id: string,
    payload: { status?: string; bump?: boolean }
  ) => {
    const res = await fetch(`/api/listings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Update failed");
      return;
    }
    showToast(
      payload.bump ? "Listing bumped fairly!" : `Status updated to ${payload.status}`
    );
    loadDashboard();
  };

  const deleteListing = async (id: string) => {
    const res = await fetch(`/api/listings/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Listing deleted");
      loadDashboard();
    }
  };

  const removeSaved = async (id: string) => {
    const res = await fetch(`/api/listings/${id}/save`, { method: "POST" });
    if (res.ok) {
      showToast("Removed from saved");
      loadDashboard();
    }
  };

  const activeListings = myListings.filter(
    (l) => l.status !== "SOLD" && l.approvalStatus !== "REJECTED"
  );
  const activeQuotaUsed = activeListings.length;
  const totalQuotaCap = verticals.reduce(
    (sum, v) => sum + (v.maxActiveListings || 0),
    0
  );
  const quotaByVertical = verticals.map((v) => {
    const used = activeListings.filter(
      (l) => (l.verticalId || "electronics") === v.id
    ).length;
    const limit = Math.max(1, v.maxActiveListings || 0);
    return {
      id: v.id,
      label: v.label || v.shortLabel,
      used,
      limit: v.maxActiveListings || 0,
      pct: Math.min(100, Math.round((used / limit) * 100)),
    };
  });

  if (authLoading) {
    return (
      <div className="max-w-[1040px] mx-auto px-4 py-16 text-center text-sm text-[#53615D]">
        Loading dashboard...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#E9F1EE] text-[#124E46] flex items-center justify-center mx-auto">
          <Package className="w-7 h-7" aria-hidden="true" />
        </div>
        <h1 className="font-heading text-2xl font-extrabold text-[#172522] tracking-tight">
          Your Dashboard
        </h1>
        <p className="text-sm text-[#53615D]">
          Sign in to manage your listings, email verification status, saved items, and
          offers.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal()}
          className="brand-btn px-6 py-2.5 rounded-[10px] text-sm font-semibold"
        >
          Sign in
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1040px] mx-auto px-3.5 sm:px-4 py-6 sm:py-8 space-y-4 sm:space-y-5 overflow-x-hidden">
      {/* Profile Header */}
      <div className="rounded-2xl border border-[#E3E7DF] bg-white px-4 py-4 sm:px-6 sm:py-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#124E46] text-white font-heading text-base sm:text-lg font-extrabold flex items-center justify-center shrink-0 tracking-tight">
            {user.avatarInitials}
          </div>
          <div className="min-w-0 space-y-1">
            <h1 className="font-heading text-lg sm:text-xl font-extrabold text-[#172522] tracking-tight truncate">
              {user.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-[13px] text-[#53615D]">
              <span>{user.city}</span>
              {user.emailVerified ? (
                <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#E6F4EC] text-[#124E46] border border-[#124E46]/15">
                  <MailCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  Email verified
                </span>
              ) : (
                <Link
                  href="/verify"
                  className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 hover:bg-amber-200 transition"
                >
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  Verify email
                </Link>
              )}
              {user.isAdmin && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
                  Admin
                </span>
              )}
            </div>
            {user.email && (
              <div className="flex items-center gap-1.5 text-xs text-[#667570] min-w-0">
                <span className="truncate font-mono text-[11px] sm:text-xs">
                  {showEmail ? user.email : maskEmail(user.email)}
                </span>
                <button
                  type="button"
                  onClick={() => setShowEmail((v) => !v)}
                  aria-label={showEmail ? "Hide email address" : "Show email address"}
                  className="p-0.5 rounded text-[#53615D] hover:text-[#124E46] hover:bg-[#E9F1EE] transition shrink-0"
                >
                  {showEmail ? (
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/sell"
            className="hidden sm:inline-flex items-center gap-1.5 brand-outline px-3.5 py-2 rounded-[10px] text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            Post listing
          </Link>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Account, privacy, and security settings"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className={`w-9 h-9 rounded-full flex items-center justify-center border transition ${
                menuOpen
                  ? "border-[#124E46] bg-[#E9F1EE] text-[#124E46]"
                  : "border-transparent text-[#53615D] hover:bg-[#EFF2EB] hover:text-[#172522]"
              }`}
            >
              <Settings className="w-[18px] h-[18px]" strokeWidth={1.9} />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-60 rounded-xl border border-[#E3E7DF] bg-white shadow-lg py-1.5 z-30 text-[13px]"
              >
                <div className="px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#667570]">
                  Account
                </div>
                <Link
                  role="menuitem"
                  href="/sell"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2 text-[#172522] hover:bg-[#F7F8F4] transition"
                >
                  <Plus className="w-4 h-4 text-[#124E46]" />
                  Post a listing
                </Link>
                <Link
                  role="menuitem"
                  href="/verify"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2 text-[#172522] hover:bg-[#F7F8F4] transition"
                >
                  <ShieldCheck className="w-4 h-4 text-[#124E46]" />
                  {user.emailVerified ? "Verification details" : "Verify email"}
                </Link>
                {user.isAdmin && (
                  <Link
                    role="menuitem"
                    href="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2 text-amber-900 hover:bg-amber-50 transition font-medium"
                  >
                    <ShieldAlert className="w-4 h-4 text-amber-700" />
                    Admin mod queue
                  </Link>
                )}

                <div className="my-1.5 border-t border-[#EFF2EB]" />
                <div className="px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#667570]">
                  Privacy &amp; Security
                </div>
                {user.email && (
                  <button
                    role="menuitem"
                    type="button"
                    onClick={() => {
                      setShowEmail((v) => !v);
                      setMenuOpen(false);
                    }}
                    className="w-full text-left flex items-center gap-2.5 px-3.5 py-2 text-[#172522] hover:bg-[#F7F8F4] transition"
                  >
                    {showEmail ? (
                      <EyeOff className="w-4 h-4 text-[#53615D]" />
                    ) : (
                      <Eye className="w-4 h-4 text-[#53615D]" />
                    )}
                    {showEmail ? "Mask email address" : "Reveal email address"}
                  </button>
                )}
                <Link
                  role="menuitem"
                  href="/privacy"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2 text-[#172522] hover:bg-[#F7F8F4] transition"
                >
                  <Lock className="w-4 h-4 text-[#53615D]" />
                  Privacy policy
                </Link>
                <Link
                  role="menuitem"
                  href="/terms"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2 text-[#172522] hover:bg-[#F7F8F4] transition"
                >
                  <FileText className="w-4 h-4 text-[#53615D]" />
                  Terms of service
                </Link>

                <div className="my-1.5 border-t border-[#EFF2EB]" />
                <button
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                  }}
                  className="w-full text-left flex items-center gap-2.5 px-3.5 py-2 text-rose-700 hover:bg-rose-50 font-semibold transition"
                >
                  <LogOut className="w-4 h-4" />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <ReconsentBanner />

      {/* Compact Summary Cards */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        <div className="rounded-2xl border border-[#E3E7DF] bg-white p-3.5 sm:p-4 space-y-1.5 min-w-0">
          <Package className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-[#172522]" strokeWidth={1.8} aria-hidden="true" />
          <div className="font-heading text-xl sm:text-2xl font-extrabold text-[#124E46] tabular-nums leading-tight">
            {totalQuotaCap > 0 ? `${activeQuotaUsed}/${totalQuotaCap}` : activeQuotaUsed}
          </div>
          <div className="text-[11px] sm:text-[13px] text-[#53615D] leading-snug truncate">
            Active listings
          </div>
        </div>

        <button
          type="button"
          onClick={() => setTab("saved")}
          className="text-left rounded-2xl border border-[#E3E7DF] bg-white hover:border-[#124E46]/40 p-3.5 sm:p-4 space-y-1.5 min-w-0 transition"
        >
          <Heart className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-[#172522]" strokeWidth={1.8} aria-hidden="true" />
          <div className="font-heading text-xl sm:text-2xl font-extrabold text-[#124E46] tabular-nums leading-tight">
            {savedListings.length}
          </div>
          <div className="text-[11px] sm:text-[13px] text-[#53615D] leading-snug truncate">
            Saved listings
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTab("chats")}
          className="text-left rounded-2xl border border-[#E3E7DF] bg-white hover:border-[#124E46]/40 p-3.5 sm:p-4 space-y-1.5 min-w-0 transition"
        >
          <MessageCircle className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-[#172522]" strokeWidth={1.8} aria-hidden="true" />
          <div className="font-heading text-xl sm:text-2xl font-extrabold text-[#124E46] tabular-nums leading-tight">
            {threads.length}
          </div>
          <div className="text-[11px] sm:text-[13px] text-[#53615D] leading-snug truncate">
            Active chats
          </div>
        </button>
      </div>

      {/* Listing Capacity Card with Progress Bars */}
      {quotaByVertical.length > 0 && (
        <section
          aria-label="Listing capacity by vertical"
          className="rounded-2xl border border-[#E3E7DF] bg-white p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-sm sm:text-[15px] font-bold text-[#172522]">
              Listing capacity
            </h2>
            <span className="text-[11px] sm:text-xs text-[#667570] tabular-nums">
              {activeQuotaUsed} of {totalQuotaCap} used
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5">
            {quotaByVertical.map((q) => {
              const atCap = q.limit > 0 && q.used >= q.limit;
              return (
                <div key={q.id} className="space-y-1.5 min-w-0">
                  <div className="flex items-center justify-between gap-2 text-xs sm:text-[13px]">
                    <span className="font-medium text-[#172522] truncate">{q.label}</span>
                    <span
                      className={`tabular-nums shrink-0 ${
                        atCap ? "font-bold text-amber-800" : "text-[#53615D]"
                      }`}
                    >
                      {q.used}/{q.limit}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${q.label} listing quota`}
                    aria-valuenow={q.used}
                    aria-valuemin={0}
                    aria-valuemax={q.limit}
                    className="h-2 w-full rounded-full bg-[#E5EEEA] overflow-hidden"
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        atCap ? "bg-amber-600" : "bg-[#124E46]"
                      }`}
                      style={{ width: `${q.pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Pill Tabs */}
      <div
        role="tablist"
        aria-label="Dashboard sections"
        className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-0.5"
      >
        {[
          { k: "listings", label: "My listings", count: myListings.length },
          { k: "saved", label: "Saved listings", count: savedListings.length },
          { k: "chats", label: "Active chats", count: threads.length },
        ].map((t) => {
          const active = tab === t.k;
          return (
            <button
              key={t.k}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setTab(t.k as "listings" | "saved" | "chats")}
              className={`px-4 py-2 rounded-full text-xs sm:text-[13px] font-semibold whitespace-nowrap transition border ${
                active
                  ? "bg-[#124E46] text-white border-[#124E46]"
                  : "bg-white text-[#4B5C57] border-[#E3E7DF] hover:border-[#124E46] hover:text-[#172522]"
              }`}
            >
              {t.label}
              {t.count > 0 && (
                <span
                  className={`ml-1.5 text-[11px] tabular-nums ${
                    active ? "text-white/80" : "text-[#667570]"
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loadError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-center justify-between gap-3">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={loadDashboard}
            className="px-3 py-1 rounded-md bg-white border border-rose-300 font-semibold text-rose-800 hover:bg-rose-100 shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {loading && (
        <div className="rounded-2xl border border-[#E3E7DF] bg-white px-4 py-10 text-center text-xs text-[#667570]">
          Refreshing your dashboard...
        </div>
      )}

      {/* My Listings */}
      {!loading && tab === "listings" && (
        <div className="space-y-3">
          {myListings.length === 0 ? (
            <div className="rounded-2xl border border-[#E3E7DF] bg-white px-6 py-12 text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#E9F1EE] text-[#124E46] flex items-center justify-center mx-auto">
                <Package className="w-6 h-6" strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="font-heading text-[15px] font-bold text-[#172522]">
                  No active listings
                </h3>
                <p className="text-xs sm:text-[13px] text-[#667570]">
                  Nothing to display yet. Post directly to verified buyers with zero fees.
                </p>
              </div>
              <Link
                href="/sell"
                className="inline-flex items-center gap-1.5 brand-btn px-5 py-2 rounded-[10px] text-xs sm:text-[13px] font-semibold"
              >
                <Plus className="w-4 h-4" />
                Post a listing
              </Link>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#E3E7DF] bg-white divide-y divide-[#EFF2EB] overflow-hidden">
              {myListings.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3.5"
                >
                  <Link
                    href={`/listings/${item.id}`}
                    className="flex items-center gap-3.5 min-w-0"
                  >
                    <div className="w-16 h-16 rounded-xl bg-[#F3F4F6] overflow-hidden shrink-0 flex items-center justify-center">
                      {item.photos[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.photos[0]}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Camera className="w-5 h-5 text-[#73767C]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-heading font-bold text-sm text-[#172522] truncate">
                          {item.title}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            item.status === "ACTIVE"
                              ? "bg-[#E6F4EC] text-[#124E46]"
                              : item.status === "RESERVED"
                                ? "bg-amber-50 text-amber-800"
                                : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {item.status}
                        </span>
                        {item.approvalStatus !== "APPROVED" && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                            {item.approvalStatus}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#53615D] tabular-nums mt-0.5">
                        {formatINR(item.priceInr)} · {item.city} · {timeAgo(item.bumpedAt)}
                      </div>
                      {item.moderationNote && item.approvalStatus !== "APPROVED" && (
                        <div className="text-xs text-amber-800 mt-0.5 break-words">
                          {item.moderationNote}
                        </div>
                      )}
                    </div>
                  </Link>

                  <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
                    {item.status !== "ACTIVE" && (
                      <button
                        type="button"
                        onClick={() => updateListing(item.id, { status: "ACTIVE" })}
                        className="px-3 py-1.5 rounded-lg border border-[#CFD6CC] bg-white text-[#172522] font-semibold transition hover:bg-[#F7F8F4]"
                      >
                        Mark active
                      </button>
                    )}
                    {item.status !== "RESERVED" && (
                      <button
                        type="button"
                        onClick={() => updateListing(item.id, { status: "RESERVED" })}
                        className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 font-semibold transition hover:bg-amber-100"
                      >
                        Reserve
                      </button>
                    )}
                    {item.status !== "SOLD" && (
                      <button
                        type="button"
                        onClick={() => updateListing(item.id, { status: "SOLD" })}
                        className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 font-semibold transition hover:bg-rose-100"
                      >
                        Mark sold
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => updateListing(item.id, { bump: true })}
                      className="px-3 py-1.5 rounded-lg bg-[#E9F1EE] text-[#124E46] font-semibold flex items-center gap-1 transition hover:bg-[#dce8e3]"
                      title="7-day anti-spam cooldown"
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5" />
                      Bump (7d)
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteListing(item.id)}
                      className="p-2 rounded-lg border border-[#E3E7DF] text-[#53615D] transition hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200"
                      aria-label="Delete listing"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Saved Listings */}
      {!loading && tab === "saved" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {savedListings.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-[#E3E7DF] bg-white px-6 py-12 text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#E9F1EE] text-[#124E46] flex items-center justify-center mx-auto">
                <Heart className="w-6 h-6" strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="font-heading text-[15px] font-bold text-[#172522]">
                  No saved listings
                </h3>
                <p className="text-xs sm:text-[13px] text-[#667570]">
                  Tap the heart icon on any listing to bookmark it here.
                </p>
              </div>
              <Link
                href="/"
                className="inline-flex items-center brand-outline px-5 py-2 rounded-[10px] text-xs sm:text-[13px] font-semibold"
              >
                Explore marketplace
              </Link>
            </div>
          ) : (
            savedListings.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[#E3E7DF] p-3.5 flex items-center justify-between gap-3 bg-white hover:border-[#124E46]/35 transition min-w-0"
              >
                <Link
                  href={`/listings/${item.id}`}
                  className="flex items-center gap-3 min-w-0 flex-1"
                >
                  <div className="w-14 h-14 rounded-xl bg-[#F3F4F6] overflow-hidden shrink-0 flex items-center justify-center">
                    {item.photos[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.photos[0]}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Camera className="w-4 h-4 text-[#73767C]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-heading font-bold text-sm text-[#172522] truncate">
                      {item.title}
                    </div>
                    <div className="text-xs text-[#53615D] tabular-nums mt-0.5">
                      {formatINR(item.priceInr)} · {item.city}
                    </div>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => removeSaved(item.id)}
                  className="text-xs font-semibold text-rose-700 px-2.5 py-1.5 rounded-lg hover:bg-rose-50 shrink-0 transition"
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Active Chats */}
      {!loading && tab === "chats" && (
        <div className="space-y-2.5">
          {threads.length === 0 ? (
            <div className="rounded-2xl border border-[#E3E7DF] bg-white px-6 py-12 text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#E9F1EE] text-[#124E46] flex items-center justify-center mx-auto">
                <MessageCircle className="w-6 h-6" strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="font-heading text-[15px] font-bold text-[#172522]">
                  No active chats
                </h3>
                <p className="text-xs sm:text-[13px] text-[#667570]">
                  Open a listing and tap Chat with Seller to start a conversation.
                </p>
              </div>
              <Link
                href="/"
                className="inline-flex items-center brand-outline px-5 py-2 rounded-[10px] text-xs sm:text-[13px] font-semibold"
              >
                Explore marketplace
              </Link>
            </div>
          ) : (
            threads.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => openChatDrawer(t.id)}
                className="w-full rounded-2xl border border-[#E3E7DF] p-3.5 sm:p-4 flex items-center justify-between gap-3 bg-white hover:border-[#124E46] text-left transition min-w-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-[#F3F4F6] overflow-hidden shrink-0 flex items-center justify-center">
                    {t.listing.photos[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={t.listing.photos[0]}
                        alt={t.listing.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <MessageCircle className="w-5 h-5 text-[#73767C]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-heading font-bold text-sm text-[#172522] truncate">
                      {t.listing.title}
                    </div>
                    <div className="text-xs text-[#53615D] truncate mt-0.5">
                      {t.otherUser.name} ·{" "}
                      {t.lastMessage
                        ? t.lastMessage.kind === "OFFER"
                          ? `Offer ${formatINR(t.lastMessage.offerAmountInr ?? 0)} (${t.lastMessage.offerStatus})`
                          : t.lastMessage.body
                        : "Start conversation"}
                    </div>
                  </div>
                </div>
                <span className="px-3 py-1.5 rounded-lg bg-[#E9F1EE] text-[#124E46] text-xs font-semibold shrink-0">
                  Open chat
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1040px] mx-auto px-4 py-16 text-center text-sm text-[#53615D]">
          Loading dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
