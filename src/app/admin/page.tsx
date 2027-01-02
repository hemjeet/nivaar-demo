"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { formatINR, timeAgo } from "@/lib/constants";
import type { ListingDTO, ReportDTO } from "@/lib/types";
import { useApp } from "@/components/AppProvider";
import { AdminCatalogTab } from "@/components/AdminCatalogTab";
import { AdminVerticalsTab } from "@/components/AdminVerticalsTab";

interface ModerationItem extends ListingDTO {
  reports: ReportDTO[];
}

interface VerificationItem {
  id: string;
  name: string;
  username: string;
  city: string;
  phone: string;
  avatarInitials: string;
  idProofType: string | null;
  aadhaarLast4: string | null;
  previewUrl: string | null;
  createdAt: string;
}

interface FeedbackItem {
  id: string;
  category: string;
  message: string;
  contact: string;
  createdAt: string;
  submitter: { id: string; username: string; name: string } | null;
}

export default function AdminModerationPage() {
  const { user, authLoading, openAuthModal, showToast } = useApp();
  const [tab, setTab] = useState<
    "listings" | "verifications" | "catalog" | "verticals" | "feedback"
  >("listings");
  const [queue, setQueue] = useState<ModerationItem[]>([]);
  const [verifications, setVerifications] = useState<VerificationItem[]>([]);
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [feedbackEnabled, setFeedbackEnabled] = useState(true);
  const [loading, setLoading] = useState(false);

  const loadAll = useCallback(async () => {
    if (!user?.isAdmin) return;
    setLoading(true);
    try {
      const [mRes, vRes, fRes] = await Promise.all([
        fetch("/api/admin/moderation", { cache: "no-store" }),
        fetch("/api/admin/verifications", { cache: "no-store" }),
        fetch("/api/admin/feedback", { cache: "no-store" }),
      ]);
      if (mRes.ok) setQueue((await mRes.json()).queue || []);
      if (vRes.ok) setVerifications((await vRes.json()).requests || []);
      if (fRes.status === 404) {
        setFeedbackEnabled(false);
        setFeedback([]);
      } else if (fRes.ok) {
        setFeedbackEnabled(true);
        setFeedback((await fRes.json()).feedback || []);
      }
    } finally {
      setLoading(false);
    }
  }, [user?.isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const actListing = async (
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
      loadAll();
    }
  };

  const actVerification = async (
    userId: string,
    decision: "APPROVED" | "REJECTED",
    note: string
  ) => {
    const res = await fetch(`/api/admin/verifications/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, note }),
    });
    if (res.ok) {
      showToast(
        decision === "APPROVED"
          ? "User verified! Posting & chat unlocked."
          : "ID verification rejected."
      );
      loadAll();
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-[1040px] mx-auto px-4 py-16 text-center text-xs text-[#73767C]">
        Loading moderation console...
      </div>
    );
  }

  if (!user || !user.isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-3">
        <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
        <h1 className="text-xl font-bold text-[#141414]">Admin Moderation Queue</h1>
        <p className="text-xs text-[#57585A]">
          Sign in with your admin account to review flagged listings and manual ID
          verifications.
        </p>
        <button
          onClick={() => openAuthModal("login")}
          className="brand-btn px-5 py-2 rounded-md text-xs font-bold"
        >
          Log in
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1040px] mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#141414]">
            Trust &amp; Moderation Console
          </h1>
          <p className="text-xs text-[#57585A]">
            Approve genuine end-user ID proofs &amp; clear flagged spam/dealer posts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
            {queue.length} listings
          </span>
          <span className="px-3 py-1 rounded-full text-xs font-bold brand-pill">
            {verifications.length} IDs
          </span>
          {feedbackEnabled && (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EFF2EB] text-[#172522]">
              {feedback.length} feedback
            </span>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#F0F1F1] pb-3">
        <button
          onClick={() => setTab("listings")}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
            tab === "listings"
              ? "bg-[#141414] text-white"
              : "bg-[#F5F6F8] text-[#57585A]"
          }`}
        >
          Listings Queue ({queue.length})
        </button>
        <button
          onClick={() => setTab("verifications")}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
            tab === "verifications"
              ? "bg-[#141414] text-white"
              : "bg-[#F5F6F8] text-[#57585A]"
          }`}
        >
          ID Verifications ({verifications.length})
        </button>
        {feedbackEnabled && (
          <button
            onClick={() => setTab("feedback")}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
              tab === "feedback"
                ? "bg-[#141414] text-white"
                : "bg-[#F5F6F8] text-[#57585A]"
            }`}
          >
            Feedback ({feedback.length})
          </button>
        )}
        <button
          onClick={() => setTab("catalog")}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
            tab === "catalog"
              ? "bg-[#141414] text-white"
              : "bg-[#F5F6F8] text-[#57585A]"
          }`}
        >
          Catalog
        </button>
        <button
          onClick={() => setTab("verticals")}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
            tab === "verticals"
              ? "bg-[#141414] text-white"
              : "bg-[#F5F6F8] text-[#57585A]"
          }`}
        >
          Categories &amp; Flags
        </button>
      </div>

      {tab === "verticals" ? (
        <AdminVerticalsTab onToast={showToast} />
      ) : tab === "catalog" ? (
        <AdminCatalogTab onToast={showToast} />
      ) : loading ? (
        <div className="py-10 text-xs text-[#73767C]">Refreshing queues...</div>
      ) : tab === "listings" ? (
        queue.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D7D9DB] py-14 text-center space-y-1.5">
            <CheckCircle2 className="w-8 h-8 text-[#008F6F] mx-auto" />
            <div className="font-bold text-sm text-[#141414]">Queue is spotless</div>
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
                      onClick={() => actListing(item.id, "APPROVED", "Cleared by moderator")}
                      className="brand-btn px-3.5 py-1.5 rounded-md font-bold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve
                    </button>
                    <button
                      onClick={() =>
                        actListing(item.id, "REJECTED", "Rejected: dealer/spam policy")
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
                {item.moderationNote && (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      <strong>Dealer Score {item.dealerFlagScore}:</strong>{" "}
                      {item.moderationNote}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      ) : tab === "feedback" ? (
        feedback.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D7D9DB] py-14 text-center space-y-1.5">
            <MessageSquare className="w-8 h-8 text-[#124B43] mx-auto" />
            <div className="font-bold text-sm text-[#141414]">
              No feedback submitted yet
            </div>
            <p className="text-xs text-[#73767C]">
              Submissions from the footer <strong>Share Feedback</strong> form appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {feedback.map((f) => (
              <div
                key={f.id}
                className="rounded-xl border border-[#E5E7EB] bg-white p-4 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full brand-pill font-bold uppercase text-[10px]">
                      {f.category}
                    </span>
                    <span className="font-semibold text-[#141414]">
                      {f.submitter ? `${f.submitter.name} (@${f.submitter.username})` : "Anonymous visitor"}
                    </span>
                  </div>
                  <span className="text-[#73767C]">{timeAgo(f.createdAt)}</span>
                </div>
                <p className="text-[#2C2C2D] whitespace-pre-line leading-relaxed">
                  {f.message}
                </p>
                {f.contact && (
                  <div className="text-[#57585A]">
                    Contact: <span className="font-medium text-[#124B43]">{f.contact}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      ) : verifications.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D7D9DB] py-14 text-center space-y-1.5">
          <BadgeCheck className="w-8 h-8 text-[#008F6F] mx-auto" />
          <div className="font-bold text-sm text-[#141414]">
            No pending ID verifications
          </div>
          <p className="text-xs text-[#73767C]">
            When new users upload a redacted ID on <code>/verify</code>, they appear
            here with a private 10-minute expiring S3 link.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {verifications.map((req) => (
            <div
              key={req.id}
              className="rounded-xl border border-[#E5E7EB] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-full bg-[#2C2C2D] text-white font-bold flex items-center justify-center shrink-0">
                  {req.avatarInitials}
                </div>
                <div className="space-y-1 text-xs">
                  <div className="font-bold text-sm text-[#141414]">
                    {req.name}{" "}
                    <span className="font-normal text-[#73767C]">
                      @{req.username}
                    </span>
                  </div>
                  <div className="text-[#57585A]">
                    {req.idProofType || "ID Proof"}
                    {req.aadhaarLast4 ? ` · Last 4: ${req.aadhaarLast4}` : ""} ·{" "}
                    {req.city} · {timeAgo(req.createdAt)}
                  </div>
                  {req.previewUrl ? (
                    <a
                      href={req.previewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-[#008F6F] hover:underline pt-0.5"
                    >
                      Open private S3 ID preview (expires in 10 min)
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <span className="text-amber-700">
                      Preview unavailable — check S3 bucket config
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs shrink-0">
                <button
                  onClick={() =>
                    actVerification(req.id, "APPROVED", "Verified manually by admin")
                  }
                  className="brand-btn px-3.5 py-2 rounded-md font-bold flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Approve
                </button>
                <button
                  onClick={() =>
                    actVerification(
                      req.id,
                      "REJECTED",
                      "Unclear or unredacted ID — please re-upload with sensitive digits covered."
                    )
                  }
                  className="px-3.5 py-2 rounded-md border border-rose-200 bg-rose-50 text-rose-700 font-bold flex items-center gap-1"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
