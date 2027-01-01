"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Send, X } from "lucide-react";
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
      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [...prev, data.message]);
        setOfferOpen(false);
        setOfferAmount("");
        showToast(`Offer of ${formatINR(amt)} sent`);
        loadThreads();
      }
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
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/40 backdrop-blur-xs"
      />
      <aside className="relative z-10 w-full max-w-[440px] h-full bg-white shadow-2xl border-l border-[#E5E7EB] flex flex-col">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-[#F0F1F1] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#141414]">Chats &amp; Offers</h2>
            <p className="text-xs text-[#73767C]">
              Persistent buyer–seller inbox
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/messages"
              onClick={onClose}
              className="text-xs font-semibold text-[#008F6F] hover:underline"
            >
              Full view
            </Link>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-[#F5F6F8] text-[#57585A]"
              aria-label="Close chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Anti-scam warning banner */}
        <div className="px-4 py-2 bg-amber-50 border-b border-amber-200/80 text-xs text-amber-900 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <span>
            <strong>Anti-scam alert:</strong> Never scan a QR code or pay advance UPI
            tokens to &quot;receive&quot; or &quot;hold&quot; money. Meet at public
            Metro/Mall zones only.
          </span>
        </div>

        {/* Thread selector strip */}
        {threads.length > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-2 border-b border-[#F0F1F1] overflow-x-auto scrollbar-none bg-[#FAFAFB]">
            {threads.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveId(t.id)}
                className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                  t.id === activeId
                    ? "bg-[#141414] text-white border-[#141414]"
                    : "bg-white text-[#57585A] border-[#E5E7EB] hover:border-[#008F6F]"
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
            <div className="px-4 py-2.5 border-b border-[#F0F1F1] flex items-center justify-between gap-3 bg-white">
              <Link
                href={`/listings/${activeThread.listing.id}`}
                onClick={onClose}
                className="flex items-center gap-2.5 min-w-0 flex-1"
              >
                <div className="w-10 h-10 rounded-md bg-[#F3F4F6] overflow-hidden shrink-0">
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
                  <div className="text-xs font-bold text-[#141414] truncate">
                    {activeThread.listing.title}
                  </div>
                  <div className="text-xs text-[#57585A] tabular-nums truncate">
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
                      String(Math.round((activeThread.listing.priceInr * 0.94) / 500) * 500)
                    );
                    setOfferOpen((v) => !v);
                  }}
                  className="brand-btn px-3 py-1.5 rounded-md text-xs font-bold shrink-0"
                >
                  Offer ₹
                </button>
              ) : (
                <span
                  className="px-2.5 py-1 rounded-md bg-[#EFF2EB] text-[#53615D] text-[11px] font-medium shrink-0"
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
              <div className="px-4 py-3 bg-[#EAF8F4] border-b border-[#008F6F]/20 flex items-center gap-2">
                <input
                  type="number"
                  value={offerAmount}
                  onChange={(e) => setOfferAmount(e.target.value)}
                  placeholder="Enter offer ₹"
                  className="flex-1 px-3 py-1.5 rounded-md bg-white border border-[#008F6F]/40 text-xs font-bold tabular-nums focus:outline-none"
                />
                <button
                  onClick={sendOffer}
                  disabled={sending}
                  className="brand-btn px-3.5 py-1.5 rounded-md text-xs font-bold"
                >
                  Send Offer
                </button>
              </div>
            )}

            {/* Safe Exchange Guidance */}
            <div className="px-4 py-2 bg-amber-50 border-b border-amber-200/80 text-[12px] text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
              <span>
                Meet at CCTV-covered public exchange zones and inspect the device before
                paying. Never scan QR codes or send advance UPI tokens.
              </span>
            </div>

            {/* Message Feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAFAFB]">
              {messages.map((m) => {
                const mine = m.senderId === user?.id;
                if (m.kind === "SYSTEM") {
                  return (
                    <div
                      key={m.id}
                      className="text-center text-xs text-[#57585A] bg-[#F0F1F1] px-3 py-1.5 rounded-md mx-auto max-w-[90%]"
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
                      } max-w-[85%] rounded-xl bg-white border border-[#124B43]/30 p-3.5 shadow-sm space-y-1.5 text-xs`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#124B43]">
                          STRUCTURED OFFER
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#EFF2EB] font-semibold text-[#172522]">
                          {m.offerStatus}
                        </span>
                      </div>
                      <div className="text-lg font-extrabold price-text text-[#172522] tabular-nums">
                        {formatINR(m.offerAmountInr ?? 0)}
                      </div>
                      <div className="text-[#4B5C57]">{m.body}</div>
                      {m.offerStatus === "PENDING" && isRecipient && (
                        <div className="flex gap-2 pt-2">
                          <button
                            onClick={() => respondOffer(m.id, "ACCEPTED")}
                            className="brand-btn px-3 py-1 rounded text-xs font-bold"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => respondOffer(m.id, "DECLINED")}
                            className="px-3 py-1 rounded border border-[#D7D9DB] text-xs font-semibold text-[#57585A]"
                          >
                            Decline
                          </button>
                        </div>
                      )}
                      <div className="text-xs text-[#73767C] pt-1">
                        {timeAgo(m.createdAt)}
                      </div>
                    </div>
                  );
                }
                return (
                  <div key={m.id} className="space-y-1">
                    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[80%] px-3.5 py-2 rounded-2xl text-xs ${
                          mine
                            ? "bg-[#141414] text-white"
                            : "bg-white border border-[#E5E7EB] text-[#2C2C2D]"
                        }`}
                      >
                        <div>{m.body}</div>
                        <div className="text-[11px] opacity-60 mt-1 text-right">
                          {timeAgo(m.createdAt)}
                        </div>
                      </div>
                    </div>
                    {m.scamFlagged && (
                      <div className="text-xs bg-rose-50 border border-rose-200 text-rose-800 rounded-md px-2.5 py-1.5">
                        Safety flag: advance payment or QR-code keyword detected. Never
                        transfer money before in-person inspection.
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {/* Quick action chips */}
            <div className="px-3 py-2 border-t border-[#F0F1F1] bg-white flex gap-1.5 overflow-x-auto scrollbar-none">
              {QUICK_CHAT_MESSAGES.map((txt) => (
                <button
                  key={txt}
                  onClick={() => sendText(txt)}
                  className="shrink-0 px-3 py-1 rounded-full bg-[#F5F6F8] hover:bg-[#EAF8F4] text-xs font-medium text-[#2C2C2D] transition"
                >
                  {txt}
                </button>
              ))}
            </div>

            {draftScamRisk && (
              <div className="px-4 py-1.5 bg-rose-50 text-xs text-rose-700 font-medium border-t border-rose-100">
                Heads up: QR / advance-token terms trigger our anti-scam shield.
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendText(draft);
              }}
              className="p-3 border-t border-[#F0F1F1] bg-white flex items-center gap-2"
            >
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 px-3.5 py-2 rounded-full bg-[#F5F6F8] text-xs focus:outline-none focus:ring-2 focus:ring-[#008F6F]/25"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="brand-btn p-2.5 rounded-full shrink-0"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-[#73767C]">
            {loadingThreads
              ? "Loading your conversations..."
              : "No active chats yet. Open any listing and tap Chat with Seller."}
          </div>
        )}
      </aside>
    </div>
  );
}
