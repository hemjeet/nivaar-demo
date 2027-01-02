"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ExternalLink, Send, X } from "lucide-react";
import {
  QUICK_CHAT_MESSAGES,
  detectScamKeyword,
  formatINR,
  timeAgo,
} from "@/lib/constants";
import type { MessageDTO, ThreadDTO } from "@/lib/types";
import { useApp } from "./AppProvider";

interface ChatDrawerProps {
  open: boolean;
  initialThreadId: string | null;
  onClose: () => void;
}

export function ChatDrawer({ open, initialThreadId, onClose }: ChatDrawerProps) {
  const { user, showToast } = useApp();
  const [threads, setThreads] = useState<ThreadDTO[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [draft, setDraft] = useState("");
  const [offerOpen, setOfferOpen] = useState(false);
  const [offerAmount, setOfferAmount] = useState("");
  const [loadingThreads, setLoadingThreads] = useState(false);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadThreads = useCallback(async () => {
    if (!user) return;
    setLoadingThreads(true);
    try {
      const res = await fetch("/api/chats", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setThreads(data.threads || []);
        setActiveId((prev) => {
          if (initialThreadId && data.threads.some((t: ThreadDTO) => t.id === initialThreadId)) {
            return initialThreadId;
          }
          if (prev && data.threads.some((t: ThreadDTO) => t.id === prev)) return prev;
          return data.threads[0]?.id ?? null;
        });
      }
    } finally {
      setLoadingThreads(false);
    }
  }, [user, initialThreadId]);

  const loadMessages = useCallback(async (threadId: string) => {
    const res = await fetch(`/api/chats/${threadId}/messages`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages || []);
    }
  }, []);

  useEffect(() => {
    if (open && user) {
      loadThreads();
    }
  }, [open, user, loadThreads]);

  useEffect(() => {
    if (open && initialThreadId) {
      setActiveId(initialThreadId);
    }
  }, [open, initialThreadId]);

  useEffect(() => {
    if (!open || !activeId) return;
    loadMessages(activeId);
    const interval = setInterval(() => loadMessages(activeId), 4000);
    return () => clearInterval(interval);
  }, [open, activeId, loadMessages]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const activeThread = threads.find((t) => t.id === activeId) || null;
  const draftScamRisk = detectScamKeyword(draft);

  const sendText = async (text: string) => {
    if (!activeId || !text.trim()) return;
    setSending(true);
    try {
      const res = await fetch(`/api/chats/${activeId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: text.trim(), kind: "TEXT" }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Message failed to send");
        return;
      }
      setMessages((prev) => [...prev, data.message]);
      setDraft("");
      loadThreads();
    } catch {
      showToast("Network error — message not sent");
    } finally {
      setSending(false);
    }
  };

  const sendOffer = async () => {
    if (!activeId || !activeThread) return;
    const amt = Number(offerAmount);
    if (!amt || amt < 100) {
      showToast("Enter a valid offer amount in ₹");
      return;
    }
    setSending(true);
    try {
      const res = await fetch(`/api/chats/${activeId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: activeThread.listing.meetupZone
            ? `Structured offer: ${formatINR(amt)} — meetup at ${activeThread.listing.meetupZone}`
            : `Structured offer: ${formatINR(amt)} (${activeThread.listing.city})`,
          kind: "OFFER",
          offerAmountInr: amt,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setMessages((prev) => [...prev, data.message]);
        setOfferOpen(false);
        setOfferAmount("");
        showToast(`Offer of ${formatINR(amt)} sent`);
        loadThreads();
      } else {
        showToast(data.error || "Could not send offer. Please check the amount.");
      }
    } catch {
      showToast("Network error — offer not sent");
    } finally {
      setSending(false);
    }
  };

  const respondOffer = async (messageId: string, status: "ACCEPTED" | "DECLINED") => {
    try {
      const res = await fetch(`/api/offers/${messageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not update offer");
        return;
      }
      if (activeId) {
        showToast(status === "ACCEPTED" ? "Offer accepted!" : "Offer declined");
        loadMessages(activeId);
        loadThreads();
      }
    } catch {
      showToast("Network error — please retry");
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Chats and offers"
    >
      {/* Softer Backdrop Overlay */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-[#172522]/25 backdrop-blur-[2px]"
      />

      {/* Responsive Drawer: full mobile, 60-70% tablet, 380-440px laptop, 440-480px desktop */}
      <aside className="relative z-10 w-full sm:w-[66%] md:w-[62%] lg:w-[420px] xl:w-[460px] h-[100dvh] max-h-[100dvh] bg-white shadow-2xl border-l border-[#E3E7DF] flex flex-col overflow-hidden">
        {/* Compact Sticky Header */}
        <div className="shrink-0 sticky top-0 z-10 px-4 py-2.5 bg-white border-b border-[#E3E7DF] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-heading text-sm font-bold text-[#172522] leading-tight truncate">
              Chats &amp; Offers
            </h2>
            <p className="text-[11px] text-[#667570] leading-tight truncate">
              Direct buyer–seller inbox
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/messages"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#124E46] hover:bg-[#E9F1EE] transition"
            >
              <span>Full view</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#EFF2EB] text-[#53615D] transition"
              aria-label="Close chat drawer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Compact Safety Banner (preserves essential warnings) */}
        <div className="shrink-0 px-3.5 py-1.5 bg-amber-50/90 border-b border-amber-200/80 text-[11px] leading-snug text-amber-950 flex items-center gap-1.5">
          <AlertTriangle
            className="w-3.5 h-3.5 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <span className="min-w-0">
            <strong>Safe exchange:</strong> Inspect in person before paying. Never scan QR
            codes or send advance UPI tokens.
          </span>
        </div>

        {/* Thread selector strip */}
        {threads.length > 0 && (
          <div className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 border-b border-[#EFF2EB] overflow-x-auto scrollbar-none bg-[#F7F8F4]">
            {threads.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveId(t.id)}
                className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap border transition shrink-0 ${
                  t.id === activeId
                    ? "bg-[#124E46] text-white border-[#124E46]"
                    : "bg-white text-[#4B5C57] border-[#E3E7DF] hover:border-[#124E46] hover:text-[#172522]"
                }`}
              >
                {t.otherUser.username}
              </button>
            ))}
          </div>
        )}

        {/* Active Listing Pin */}
        {activeThread ? (
          <>
            <div className="shrink-0 px-3.5 py-2 border-b border-[#EFF2EB] flex items-center justify-between gap-2.5 bg-white">
              <Link
                href={`/listings/${activeThread.listing.id}`}
                onClick={onClose}
                className="flex items-center gap-2.5 min-w-0 flex-1"
              >
                <div className="w-9 h-9 rounded-lg bg-[#EFF2EB] overflow-hidden shrink-0">
                  {activeThread.listing.photos[0] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={activeThread.listing.photos[0]}
                      alt={activeThread.listing.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-heading text-xs font-bold text-[#172522] truncate">
                    {activeThread.listing.title}
                  </div>
                  <div className="text-[11px] text-[#53615D] tabular-nums truncate">
                    {formatINR(activeThread.listing.priceInr)} ·{" "}
                    {activeThread.listing.meetupZone || activeThread.listing.city}
                  </div>
                </div>
              </Link>
              {activeThread.listing.status === "ACTIVE" &&
              activeThread.listing.negotiable !== false ? (
                <button
                  type="button"
                  onClick={() => {
                    setOfferAmount(
                      String(
                        Math.round((activeThread.listing.priceInr * 0.94) / 500) * 500
                      )
                    );
                    setOfferOpen((v) => !v);
                  }}
                  className="brand-btn px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0"
                >
                  Offer ₹
                </button>
              ) : (
                <span
                  className="px-2.5 py-1 rounded-lg bg-[#EFF2EB] text-[#53615D] text-[11px] font-medium shrink-0"
                  title={
                    activeThread.listing.status !== "ACTIVE"
                      ? `Offers disabled (${activeThread.listing.status.toLowerCase()})`
                      : "Firm price — offers disabled"
                  }
                >
                  {activeThread.listing.status !== "ACTIVE"
                    ? activeThread.listing.status
                    : "Firm"}
                </span>
              )}
            </div>

            {offerOpen && (
              <div className="shrink-0 px-3.5 py-2.5 bg-[#E9F1EE] border-b border-[#124E46]/15 flex items-center gap-2">
                <input
                  type="number"
                  value={offerAmount}
                  onChange={(e) => setOfferAmount(e.target.value)}
                  placeholder="Enter offer ₹"
                  aria-label="Offer amount in rupees"
                  className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-white border border-[#124E46]/30 text-xs font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#124E46]/25"
                />
                <button
                  type="button"
                  onClick={sendOffer}
                  disabled={sending}
                  className="brand-btn px-3.5 py-1.5 rounded-lg text-xs font-semibold shrink-0"
                >
                  Send Offer
                </button>
              </div>
            )}

            {/* Scrollable Message Feed */}
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3.5 py-3 space-y-2.5 bg-[#F7F8F4]">
              {messages.map((m) => {
                const mine = m.senderId === user?.id;
                if (m.kind === "SYSTEM") {
                  return (
                    <div
                      key={m.id}
                      className="text-center text-[11px] text-[#53615D] bg-[#EFF2EB] px-3 py-1.5 rounded-lg mx-auto max-w-[92%] break-words"
                    >
                      {m.body}
                    </div>
                  );
                }
                if (m.kind === "OFFER") {
                  const isRecipient = m.senderId !== user?.id;
                  return (
                    <div
                      key={m.id}
                      className={`${
                        mine ? "ml-auto" : "mr-auto"
                      } max-w-[85%] rounded-2xl bg-white border border-[#124E46]/25 p-3.5 shadow-xs space-y-1.5 text-xs min-w-0`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#124E46]">
                          STRUCTURED OFFER
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#EFF2EB] text-[11px] font-semibold text-[#172522]">
                          {m.offerStatus}
                        </span>
                      </div>
                      <div className="font-heading text-lg font-extrabold text-[#172522] tabular-nums">
                        {formatINR(m.offerAmountInr ?? 0)}
                      </div>
                      <div className="text-[#4B5C57] break-words">{m.body}</div>
                      {m.offerStatus === "PENDING" && isRecipient && (
                        <div className="flex gap-2 pt-1.5">
                          <button
                            type="button"
                            onClick={() => respondOffer(m.id, "ACCEPTED")}
                            className="brand-btn px-3 py-1 rounded-lg text-xs font-semibold"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => respondOffer(m.id, "DECLINED")}
                            className="px-3 py-1 rounded-lg border border-[#CFD6CC] bg-white text-xs font-semibold text-[#4B5C57] hover:bg-[#F7F8F4]"
                          >
                            Decline
                          </button>
                        </div>
                      )}
                      <div className="text-[11px] text-[#667570] pt-0.5">
                        {timeAgo(m.createdAt)}
                      </div>
                    </div>
                  );
                }
                return (
                  <div key={m.id} className="space-y-1 min-w-0">
                    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[82%] px-3.5 py-2 text-xs leading-relaxed break-words ${
                          mine
                            ? "bg-[#124E46] text-white rounded-2xl rounded-br-md"
                            : "bg-white border border-[#E3E7DF] text-[#172522] rounded-2xl rounded-bl-md"
                        }`}
                      >
                        <div>{m.body}</div>
                        <div
                          className={`text-[10px] mt-1 text-right ${
                            mine ? "text-white/75" : "text-[#667570]"
                          }`}
                        >
                          {timeAgo(m.createdAt)}
                        </div>
                      </div>
                    </div>
                    {m.scamFlagged && (
                      <div className="text-[11px] bg-rose-50 border border-rose-200 text-rose-800 rounded-lg px-2.5 py-1.5 break-words">
                        Safety flag: advance payment or QR-code keyword detected. Never
                        transfer money before in-person inspection.
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {/* Sticky Bottom Quick Chips & Composer */}
            <div className="shrink-0 bg-white border-t border-[#E3E7DF] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <div className="px-3 pt-2 pb-1.5 flex gap-1.5 overflow-x-auto scrollbar-none">
                {QUICK_CHAT_MESSAGES.map((txt) => (
                  <button
                    key={txt}
                    type="button"
                    onClick={() => sendText(txt)}
                    className="shrink-0 px-3 py-1 rounded-full bg-[#F7F8F4] border border-[#E3E7DF] hover:bg-[#E9F1EE] hover:border-[#124E46]/30 text-[11px] font-medium text-[#172522] transition"
                  >
                    {txt}
                  </button>
                ))}
              </div>

              {draftScamRisk && (
                <div className="px-3.5 py-1.5 bg-rose-50 text-[11px] text-rose-700 font-medium border-t border-rose-100">
                  Heads up: QR / advance-token terms trigger our anti-scam shield.
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendText(draft);
                }}
                className="px-3 pt-1.5 flex items-center gap-2"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Type a message..."
                  aria-label="Message text"
                  className="flex-1 min-w-0 px-3.5 py-2 rounded-full bg-[#F7F8F4] border border-[#E3E7DF] text-xs text-[#172522] placeholder:text-[#667570] focus:outline-none focus:ring-2 focus:ring-[#124E46]/25 focus:border-[#124E46]"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="brand-btn w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-[#667570]">
            {loadingThreads
              ? "Loading your conversations..."
              : "No active chats yet. Open any listing and tap Chat with Seller."}
          </div>
        )}
      </aside>
    </div>
  );
}
