"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, ShieldAlert, XCircle } from "lucide-react";
import { formatINR, timeAgo } from "@/lib/constants";
import type { ListingDTO, ReportDTO } from "@/lib/types";
import { useApp } from "@/components/AppProvider";

interface ModerationItem extends ListingDTO {
  reports: ReportDTO[];
}

export default function AdminModerationPage() {
  const { user, authLoading, openAuthModal, showToast } = useApp();
  const [queue, setQueue] = useState<ModerationItem[]>([]);
  const [loading, setLoading] = useState(false);

  const loadQueue = useCallback(async () => {
    if (!user?.isAdmin) return;
    setLoading(true);
    try {
      const res = await fetch("/api/admin/moderation", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setQueue(data.queue || []);
      }
    } finally {
      setLoading(false);
    }
  }, [user?.isAdmin]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const act = async (
    id: string,
    approvalStatus: "APPROVED" | "REJECTED",
    note: string
  ) => {
    const res = await fetch(`/api/admin/moderation/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approvalStatus, moderationNote: note }),
    });
    if (res.ok) {
      showToast(
        approvalStatus === "APPROVED"
          ? "Listing approved & live on feed"
          : "Listing rejected & removed from feed"
      );
      loadQueue();
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-[1040px] mx-auto px-4 py-16 text-center text-xs text-[#73767C]">
        Loading moderation queue...
      </div>
    );
  }

  if (!user || !user.isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-3">
        <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
        <h1 className="text-xl font-bold text-[#141414]">Admin Moderation Queue</h1>
        <p className="text-xs text-[#57585A]">
          Sign in with the demo admin account (<code>kabir.sethi</code>) to review
          flagged spam, dealer, and reported listings.
        </p>
        <button
          onClick={() => openAuthModal()}
          className="brand-btn px-5 py-2 rounded-md text-xs font-bold"
        >
          Sign in
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1040px] mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#141414]">
            Trust &amp; Moderation Queue
          </h1>
          <p className="text-xs text-[#57585A]">
            Auto-held listings flagged for spam, dealer phrasing, unrealistic pricing,
            or community reports.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-bold brand-pill">
          {queue.length} pending review
        </span>
      </div>

      {loading ? (
        <div className="py-10 text-xs text-[#73767C]">Refreshing queue...</div>
      ) : queue.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D7D9DB] py-14 text-center space-y-1.5">
          <CheckCircle2 className="w-8 h-8 text-[#008F6F] mx-auto" />
          <div className="font-bold text-sm text-[#141414]">Queue is spotless</div>
          <p className="text-xs text-[#73767C]">
            No suspected dealer, spam, or reported listings waiting for review.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {queue.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-900">
                      {item.approvalStatus}
                    </span>
                    <Link
                      href={`/listings/${item.id}`}
                      className="font-bold text-sm text-[#141414] hover:underline"
                    >
                      {item.title}
                    </Link>
                  </div>
                  <div className="text-xs text-[#57585A] tabular-nums">
                    {formatINR(item.priceInr)} (Fair: {formatINR(item.fairLowInr)}–
                    {formatINR(item.fairHighInr)}) · @{item.seller.username} ·{" "}
                    {item.city} · {timeAgo(item.createdAt)}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs shrink-0">
                  <button
                    onClick={() =>
                      act(item.id, "APPROVED", "Cleared by moderator")
                    }
                    className="brand-btn px-3.5 py-1.5 rounded-md font-bold flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    onClick={() =>
                      act(item.id, "REJECTED", "Rejected: dealer/spam policy violation")
                    }
                    className="px-3.5 py-1.5 rounded-md border border-rose-200 bg-rose-50 text-rose-700 font-bold flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              </div>

              <div className="text-xs text-[#2C2C2D] bg-[#F8FAFC] p-3 rounded-lg border border-[#EEF0F2]">
                {item.description}
              </div>

              {(item.moderationNote ||
                item.dealerFlagScore > 0 ||
                item.spamFlags.length > 0) && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Auto-Guard Flags (Dealer Score: {item.dealerFlagScore})
                  </div>
                  {item.moderationNote && <div>{item.moderationNote}</div>}
                </div>
              )}

              {item.reports.length > 0 && (
                <div className="space-y-1 text-xs">
                  <div className="font-bold text-rose-700">
                    Community Reports ({item.reports.length})
                  </div>
                  {item.reports.map((r) => (
                    <div
                      key={r.id}
                      className="px-3 py-1.5 rounded bg-rose-50 text-rose-800 border border-rose-100"
                    >
                      <strong>{r.reason}</strong> by @{r.reporter.username}
                      {r.details ? ` — ${r.details}` : ""}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
