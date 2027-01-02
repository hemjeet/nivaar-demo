"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpCircle,
  Camera,
  LogOut,
  MailCheck,
  MessageCircle,
  Plus,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { formatINR, timeAgo } from "@/lib/constants";
import type { ListingDTO, ThreadDTO, VerticalDTO } from "@/lib/types";
import { useApp } from "@/components/AppProvider";
import { ReconsentBanner } from "@/components/ReconsentBanner";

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
  const quotaByVertical = verticals.map((v) => ({
    id: v.id,
    shortLabel: v.shortLabel || v.label,
    used: activeListings.filter((l) => (l.verticalId || "electronics") === v.id).length,
    limit: v.maxActiveListings,
  }));

  if (authLoading) {
    return (
      <div className="max-w-[1100px] mx-auto px-4 py-16 text-center text-xs text-[#73767C]">
        Loading dashboard...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#141414]">Your Dashboard</h1>
        <p className="text-xs text-[#57585A]">
          Sign in to manage your listings, email verification status, saved items, and offers.
        </p>
        <button
          onClick={() => openAuthModal()}
          className="brand-btn px-6 py-2.5 rounded-md text-sm font-bold"
        >
          Sign in
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1100px] mx-auto px-4 py-8 space-y-6">
      {/* Profile & Verification Card */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full bg-[#2C2C2D] text-white text-lg font-bold flex items-center justify-center shrink-0">
            {user.avatarInitials}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-[#141414]">{user.name}</h1>
              {user.emailVerified ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full brand-pill">
                  <MailCheck className="w-3.5 h-3.5" />
                  Email Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Email Verification Pending
                </span>
              )}
            </div>
            <div className="text-xs text-[#57585A]">
              {user.city} · End-User Account
              {user.email ? ` · ${user.email}` : ""}
              {user.isAdmin ? " · Admin Moderator" : ""}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!user.emailVerified && (
            <Link
              href="/verify"
              className="brand-btn px-4 py-2 rounded-md text-xs font-bold"
            >
              Verify Email
            </Link>
          )}
          {user.isAdmin && (
            <Link
              href="/admin"
              className="px-3 py-2 rounded-md border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold"
            >
              Mod Queue
            </Link>
          )}
          <Link
            href="/sell"
            className="brand-outline px-4 py-2 rounded-md text-xs font-bold flex items-center gap-1"
          >
            <Plus className="w-4 h-4" />
            Post Listing
          </Link>
          <button
            onClick={logout}
            className="px-3 py-2 rounded-md border border-[#E5E7EB] text-xs font-semibold text-[#57585A] hover:bg-[#F5F6F8] flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </div>

      <ReconsentBanner />

      {/* KPI Strip with Per-Vertical End-User Quotas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-[#E5E7EB] p-4 bg-white">
          <div className="text-xs text-[#73767C]">Active Listing Quota</div>
          <div className="text-2xl font-extrabold text-[#141414] tabular-nums mt-0.5">
            {activeQuotaUsed}{" "}
            <span className="text-sm font-medium text-[#73767C]">
              {totalQuotaCap > 0 ? `/ ${totalQuotaCap} total` : "active"}
            </span>
          </div>
          {quotaByVertical.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {quotaByVertical.map((q) => (
                <span
                  key={q.id}
                  className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#F5F6F8] text-[#4B5C57] tabular-nums"
                >
                  {q.shortLabel}: {q.used}/{q.limit}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="rounded-xl border border-[#E5E7EB] p-4 bg-white">
          <div className="text-xs text-[#73767C]">Saved Listings</div>
          <div className="text-2xl font-extrabold text-[#141414] tabular-nums mt-0.5">
            {savedListings.length}
          </div>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] p-4 bg-white">
          <div className="text-xs text-[#73767C]">Active Chats</div>
          <div className="text-2xl font-extrabold text-[#141414] tabular-nums mt-0.5">
            {threads.length}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#F0F1F1] pb-3 overflow-x-auto">
        {[
          { k: "listings", label: `My Listings (${myListings.length})` },
          { k: "saved", label: `Saved Listings (${savedListings.length})` },
          { k: "chats", label: `Active Chats (${threads.length})` },
        ].map((t) => (
          <button
            key={t.k}
            onClick={() => setTab(t.k as "listings" | "saved" | "chats")}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
              tab === t.k
                ? "bg-[#141414] text-white"
                : "bg-[#F5F6F8] text-[#57585A] hover:text-[#141414]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loadError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-center justify-between gap-3">
          <span>{loadError}</span>
          <button
            onClick={loadDashboard}
            className="px-3 py-1 rounded-md bg-white border border-rose-300 font-semibold text-rose-800 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      )}

      {loading && <div className="text-xs text-[#667570] py-6">Refreshing your dashboard...</div>}

      {!loading && tab === "listings" && (
        <div className="divide-y divide-[#F0F1F1] border-y border-[#F0F1F1]">
          {myListings.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#73767C] space-y-2">
              <div>You haven&apos;t posted any listings yet.</div>
              <Link href="/sell" className="inline-block brand-btn px-4 py-2 rounded-md font-bold">
                Post your first listing
              </Link>
            </div>
          ) : (
            myListings.map((item) => (
              <div
                key={item.id}
                className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <Link href={`/listings/${item.id}`} className="flex items-center gap-3.5 min-w-0">
                  <div className="w-16 h-16 rounded-lg bg-[#F3F4F6] overflow-hidden shrink-0 flex items-center justify-center">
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
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#141414] truncate">
                        {item.title}
                      </span>
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded ${
                          item.status === "ACTIVE"
                            ? "brand-pill"
                            : item.status === "RESERVED"
                              ? "bg-amber-50 text-amber-800"
                              : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {item.status}
                      </span>
                      {item.approvalStatus !== "APPROVED" && (
                        <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                          {item.approvalStatus}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#57585A] tabular-nums mt-0.5">
                      {formatINR(item.priceInr)} · {item.city} · {timeAgo(item.bumpedAt)}
                    </div>
                    {item.moderationNote && item.approvalStatus !== "APPROVED" && (
                      <div className="text-xs text-amber-800 mt-0.5">
                        {item.moderationNote}
                      </div>
                    )}
                  </div>
                </Link>

                <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
                  {item.status !== "ACTIVE" && (
                    <button
                      onClick={() => updateListing(item.id, { status: "ACTIVE" })}
                      className="px-3 py-1.5 rounded-md border border-[#D7D9DB] bg-white text-[#141414] font-semibold transition hover:bg-[#F3F4F6] hover:border-[#9CA3AF] active:scale-[0.97]"
                    >
                      Mark Active
                    </button>
                  )}
                  {item.status !== "RESERVED" && (
                    <button
                      onClick={() => updateListing(item.id, { status: "RESERVED" })}
                      className="px-3 py-1.5 rounded-md border border-amber-300 bg-amber-50 text-amber-900 font-semibold transition hover:bg-amber-100 hover:border-amber-400 active:scale-[0.97]"
                    >
                      Reserve
                    </button>
                  )}
                  {item.status !== "SOLD" && (
                    <button
                      onClick={() => updateListing(item.id, { status: "SOLD" })}
                      className="px-3 py-1.5 rounded-md border border-rose-200 bg-rose-50 text-rose-700 font-semibold transition hover:bg-rose-100 hover:border-rose-300 active:scale-[0.97]"
                    >
                      Mark Sold
                    </button>
                  )}
                  <button
                    onClick={() => updateListing(item.id, { bump: true })}
                    className="px-3 py-1.5 rounded-md brand-pill font-semibold flex items-center gap-1 transition hover:bg-[#D5F2EA] hover:shadow-xs active:scale-[0.97]"
                    title="7-day anti-spam cooldown"
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5" />
                    Bump (7d)
                  </button>
                  <button
                    onClick={() => deleteListing(item.id)}
                    className="p-2 rounded-md border border-[#E5E7EB] text-[#73767C] transition hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 active:scale-[0.97]"
                    aria-label="Delete listing"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {!loading && tab === "saved" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {savedListings.length === 0 ? (
            <div className="col-span-full py-12 text-center text-xs text-[#73767C]">
              No saved listings yet.
            </div>
          ) : (
            savedListings.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#E5E7EB] p-3.5 flex items-center justify-between gap-3 bg-white"
              >
                <Link href={`/listings/${item.id}`} className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-14 h-14 rounded-lg bg-[#F3F4F6] overflow-hidden shrink-0 flex items-center justify-center">
                    {item.photos[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.photos[0]} alt={item.title} className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="w-4 h-4 text-[#73767C]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#141414] truncate">{item.title}</div>
                    <div className="text-xs text-[#57585A] tabular-nums">
                      {formatINR(item.priceInr)} · {item.city}
                    </div>
                  </div>
                </Link>
                <button
                  onClick={() => removeSaved(item.id)}
                  className="text-xs font-semibold text-rose-600 px-2.5 py-1 rounded hover:bg-rose-50"
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {!loading && tab === "chats" && (
        <div className="space-y-3">
          {threads.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#73767C]">
              No active chats yet.
            </div>
          ) : (
            threads.map((t) => (
              <button
                key={t.id}
                onClick={() => openChatDrawer(t.id)}
                className="w-full rounded-xl border border-[#E5E7EB] p-4 flex items-center justify-between gap-3 bg-white hover:border-[#008F6F] text-left transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-lg bg-[#F3F4F6] overflow-hidden shrink-0 flex items-center justify-center">
                    {t.listing.photos[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={t.listing.photos[0]} alt={t.listing.title} className="w-full h-full object-cover" />
                    ) : (
                      <MessageCircle className="w-5 h-5 text-[#73767C]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#141414] truncate">{t.listing.title}</div>
                    <div className="text-xs text-[#57585A] truncate">
                      {t.otherUser.name} ·{" "}
                      {t.lastMessage
                        ? t.lastMessage.kind === "OFFER"
                          ? `Offer ${formatINR(t.lastMessage.offerAmountInr ?? 0)} (${t.lastMessage.offerStatus})`
                          : t.lastMessage.body
                        : "Start conversation"}
                    </div>
                  </div>
                </div>
                <span className="px-3 py-1.5 rounded-md brand-pill text-xs font-bold shrink-0">
                  Open Chat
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
        <div className="max-w-[1100px] mx-auto px-4 py-16 text-center text-xs text-[#73767C]">
          Loading dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
