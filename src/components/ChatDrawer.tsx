"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  ExternalLink,
  MessageCircle,
  Minus,
  Send,
  X,
} from "lucide-react";
import {
  QUICK_CHAT_MESSAGES,
  detectScamKeyword,
  formatINR,
  timeAgo,
} from "@/lib/constants";
import type { MessageDTO, ThreadDTO } from "@/lib/types";
import { useApp } from "./AppProvider";

interface ChatDrawerProps {
  openThreadIds: string[];
  inboxOpen: boolean;
  focusRequest: { threadId: string; seq: number } | null;
  onOpenThread: (threadId: string) => void;
  onCloseThread: (threadId: string) => void;
  onCloseInbox: () => void;
  onOpenInbox: () => void;
}

function getMaxExpandedWindows(): number {
  if (typeof window === "undefined") return 2;
  const w = window.innerWidth;
  if (w >= 1360) return 3;
  if (w >= 768) return 2;
  return 1;
}

interface FloatingChatWindowProps {
  threadId: string;
  thread: ThreadDTO | null;
  onMinimize: () => void;
  onClose: () => void;
  onBackToInbox?: () => void;
  onThreadsChanged: () => void;
}

function FloatingChatWindow({
  threadId,
  thread,
  onMinimize,
  onClose,
  onBackToInbox,
  onThreadsChanged,
}: FloatingChatWindowProps) {
  const { user, showToast } = useApp();
  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [draft, setDraft] = useState("");
  const [offerOpen, setOfferOpen] = useState(false);
  const [offerAmount, setOfferAmount] = useState("");
  const [sending, setSending] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadMessages = useCallback(async () => {
    const res = await fetch(`/api/chats/${threadId}/messages`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages || []);
    }
  }, [threadId]);

  useEffect(() => {
    setThumbFailed(false);
  }, [thread?.listing.id]);

  useEffect(() => {
    loadMessages();
    const interval = setInterval(loadMessages, 4000);
    return () => clearInterval(interval);
  }, [loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const draftScamRisk = detectScamKeyword(draft);
  const thumbSrc = thread?.listing.photos[0] || "";
  const showThumb = Boolean(thumbSrc) && !thumbFailed;

  const sendText = async (text: string) => {
    if (!text.trim()) return;
    setSending(true);
    try {
      const res = await fetch(`/api/chats/${threadId}/messages`, {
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
      onThreadsChanged();
    } catch {
      showToast("Network error — message not sent");
    } finally {
      setSending(false);
    }
  };

  const sendOffer = async () => {
    if (!thread) return;
    const amt = Number(offerAmount);
    if (!amt || amt < 100) {
      showToast("Enter a valid offer amount in ₹");
      return;
    }
    setSending(true);
    try {
      const res = await fetch(`/api/chats/${threadId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: thread.listing.meetupZone
            ? `Structured offer: ${formatINR(amt)} — meetup at ${thread.listing.meetupZone}`
            : `Structured offer: ${formatINR(amt)} (${thread.listing.city})`,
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
        onThreadsChanged();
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
      showToast(status === "ACCEPTED" ? "Offer accepted!" : "Offer declined");
      loadMessages();
      onThreadsChanged();
    } catch {
      showToast("Network error — please retry");
    }
  };

  return (
    <aside
      role="dialog"
      aria-label={thread ? `Chat with ${thread.otherUser.name}` : "Chat window"}
      className="pointer-events-auto w-full h-[100dvh] sm:w-[340px] lg:w-[348px] sm:h-[min(520px,calc(100dvh-96px))] sm:max-h-[calc(100dvh-96px)] bg-white sm:rounded-2xl sm:border sm:border-[#E3E7DF] shadow-[0_12px_36px_rgba(18,78,70,0.18)] flex flex-col overflow-hidden shrink-0"
    >
      {/* Compact Sticky Header */}
      <div className="shrink-0 px-3.5 py-2.5 bg-white border-b border-[#E3E7DF] flex items-center justify-between gap-2">
        <div className="min-w-0 flex items-center gap-2">
          {onBackToInbox && (
            <button
              type="button"
              onClick={onBackToInbox}
              aria-label="Back to inbox"
              className="sm:hidden w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#EFF2EB] text-[#53615D] shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <span className="w-7 h-7 rounded-full bg-[#124E46] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
            {thread?.otherUser.avatarInitials || <MessageCircle className="w-3.5 h-3.5" />}
          </span>
          <div className="min-w-0">
            <h2 className="font-heading text-[13px] font-bold text-[#172522] leading-tight truncate">
              {thread ? thread.otherUser.name : "Loading chat..."}
            </h2>
            <p className="text-[11px] text-[#667570] leading-tight truncate">
              {thread ? `@${thread.otherUser.username}` : "Direct chat"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <Link
            href="/messages"
            onClick={onClose}
            title="Full view"
            aria-label="Open full inbox"
            className="w-7 h-7 rounded-full flex items-center justify-center text-[#124E46] hover:bg-[#E9F1EE] transition"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={onMinimize}
            className="hidden sm:inline-flex w-7 h-7 rounded-full items-center justify-center hover:bg-[#EFF2EB] text-[#53615D] transition"
            aria-label="Minimize chat"
            title="Minimize"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#EFF2EB] text-[#53615D] transition"
            aria-label="Close chat"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Compact Safety Banner */}
      <div className="shrink-0 px-3 py-1.5 bg-amber-50/90 border-b border-amber-200/80 text-[10.5px] leading-snug text-amber-950 flex items-center gap-1.5">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" aria-hidden="true" />
        <span className="min-w-0">
          <strong>Safe exchange:</strong> Inspect in person. Never scan QR codes or send
          advance UPI tokens.
        </span>
      </div>

      {/* Pinned Listing Summary */}
      {thread && (
        <div className="shrink-0 px-3 py-2 border-b border-[#EFF2EB] flex items-center justify-between gap-2 bg-white">
          <Link
            href={`/listings/${thread.listing.id}`}
            onClick={onClose}
            className="flex items-center gap-2 min-w-0 flex-1"
          >
            <div className="w-8 h-8 rounded-lg bg-[#E9F1EE] border border-[#E3E7DF] overflow-hidden shrink-0 flex items-center justify-center text-[#124E46]/70">
              {showThumb ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={thumbSrc}
                  alt={thread.listing.title}
                  onError={() => setThumbFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <div className="font-heading text-xs font-bold text-[#172522] truncate">
                {thread.listing.title}
              </div>
              <div className="text-[11px] text-[#53615D] tabular-nums truncate">
                {formatINR(thread.listing.priceInr)} ·{" "}
                {thread.listing.meetupZone || thread.listing.city}
              </div>
            </div>
          </Link>
          {thread.listing.status === "ACTIVE" && thread.listing.negotiable !== false ? (
            <button
              type="button"
              onClick={() => {
                setOfferAmount(
                  String(Math.round((thread.listing.priceInr * 0.94) / 500) * 500)
                );
                setOfferOpen((v) => !v);
              }}
              className="brand-btn px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0"
            >
              Offer ₹
            </button>
          ) : (
            <span className="px-2 py-1 rounded-lg bg-[#EFF2EB] text-[#53615D] text-[10px] font-medium shrink-0">
              {thread.listing.status !== "ACTIVE" ? thread.listing.status : "Firm"}
            </span>
          )}
        </div>
      )}

      {offerOpen && (
        <div className="shrink-0 px-3 py-2 bg-[#E9F1EE] border-b border-[#124E46]/15 flex items-center gap-2">
          <input
            type="number"
            value={offerAmount}
            onChange={(e) => setOfferAmount(e.target.value)}
            placeholder="Offer ₹"
            aria-label="Offer amount in rupees"
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white border border-[#124E46]/30 text-xs font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#124E46]/25"
          />
          <button
            type="button"
            onClick={sendOffer}
            disabled={sending}
            className="brand-btn px-3 py-1.5 rounded-lg text-[11px] font-semibold shrink-0"
          >
            Send
          </button>
        </div>
      )}

      {/* Scrollable Message Feed */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 py-2.5 space-y-2 bg-[#F7F8F4]">
        {messages.map((m) => {
          const mine = m.senderId === user?.id;
          if (m.kind === "SYSTEM") {
            return (
              <div
                key={m.id}
                className="text-center text-[10.5px] text-[#53615D] bg-[#EFF2EB] px-2.5 py-1 rounded-lg mx-auto max-w-[92%] break-words"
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
                } max-w-[85%] rounded-2xl bg-white border border-[#124E46]/25 p-2.5 shadow-xs space-y-1 text-xs min-w-0`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[10px] text-[#124E46]">OFFER</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-[#EFF2EB] text-[10px] font-semibold text-[#172522]">
                    {m.offerStatus}
                  </span>
                </div>
                <div className="font-heading text-base font-extrabold text-[#172522] tabular-nums">
                  {formatINR(m.offerAmountInr ?? 0)}
                </div>
                <div className="text-[11px] text-[#4B5C57] break-words">{m.body}</div>
                {m.offerStatus === "PENDING" && isRecipient && (
                  <div className="flex gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => respondOffer(m.id, "ACCEPTED")}
                      className="brand-btn px-2.5 py-1 rounded-lg text-[11px] font-semibold"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => respondOffer(m.id, "DECLINED")}
                      className="px-2.5 py-1 rounded-lg border border-[#CFD6CC] bg-white text-[11px] font-semibold text-[#4B5C57] hover:bg-[#F7F8F4]"
                    >
                      Decline
                    </button>
                  </div>
                )}
                <div className="text-[10px] text-[#667570]">{timeAgo(m.createdAt)}</div>
              </div>
            );
          }
          return (
            <div key={m.id} className="space-y-1 min-w-0">
              <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[82%] px-3 py-1.5 text-xs leading-relaxed break-words ${
                    mine
                      ? "bg-[#124E46] text-white rounded-2xl rounded-br-md"
                      : "bg-white border border-[#E3E7DF] text-[#172522] rounded-2xl rounded-bl-md"
                  }`}
                >
                  <div>{m.body}</div>
                  <div
                    className={`text-[10px] mt-0.5 text-right ${
                      mine ? "text-white/75" : "text-[#667570]"
                    }`}
                  >
                    {timeAgo(m.createdAt)}
                  </div>
                </div>
              </div>
              {m.scamFlagged && (
                <div className="text-[10.5px] bg-rose-50 border border-rose-200 text-rose-800 rounded-lg px-2 py-1 break-words">
                  Safety flag: advance payment or QR-code keyword detected. Never transfer
                  money before in-person inspection.
                </div>
              )}
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Sticky Bottom Quick Chips & Composer */}
      <div className="shrink-0 bg-white border-t border-[#E3E7DF] pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="px-2.5 pt-1.5 pb-1 flex gap-1.5 overflow-x-auto scrollbar-none">
          {QUICK_CHAT_MESSAGES.map((txt) => (
            <button
              key={txt}
              type="button"
              onClick={() => sendText(txt)}
              className="shrink-0 px-2.5 py-1 rounded-full bg-[#F7F8F4] border border-[#E3E7DF] hover:bg-[#E9F1EE] hover:border-[#124E46]/30 text-[10.5px] font-medium text-[#172522] transition"
            >
              {txt}
            </button>
          ))}
        </div>

        {draftScamRisk && (
          <div className="px-3 py-1 bg-rose-50 text-[10.5px] text-rose-700 font-medium border-t border-rose-100">
            Heads up: QR / advance-token terms trigger our anti-scam shield.
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendText(draft);
          }}
          className="px-2.5 pt-1 flex items-center gap-1.5"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type a message..."
            aria-label="Message text"
            className="flex-1 min-w-0 px-3 py-1.5 rounded-full bg-[#F7F8F4] border border-[#E3E7DF] text-xs text-[#172522] placeholder:text-[#667570] focus:outline-none focus:ring-2 focus:ring-[#124E46]/25 focus:border-[#124E46]"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="brand-btn w-8 h-8 rounded-full flex items-center justify-center shrink-0"
            aria-label="Send message"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </aside>
  );
}

interface InboxThreadRowProps {
  thread: ThreadDTO;
  isOpen: boolean;
  onSelect: () => void;
}

function InboxThreadRow({ thread, isOpen, onSelect }: InboxThreadRowProps) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const src = thread.listing.photos[0] || "";
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full px-3.5 py-2.5 flex items-center gap-2.5 text-left transition border-b border-[#EFF2EB] last:border-b-0 ${
        isOpen ? "bg-[#E9F1EE]/60" : "hover:bg-[#F7F8F4]"
      }`}
    >
      <div className="w-9 h-9 rounded-lg bg-[#E9F1EE] border border-[#E3E7DF] overflow-hidden shrink-0 flex items-center justify-center text-[#124E46]/70">
        {src && !thumbFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={thread.listing.title}
            onError={() => setThumbFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <Camera className="w-4 h-4" aria-hidden="true" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="font-heading text-xs font-bold text-[#172522] truncate">
            {thread.otherUser.name}
          </span>
          {isOpen && (
            <span className="text-[10px] font-semibold text-[#124E46] shrink-0">
              Open
            </span>
          )}
        </div>
        <div className="text-[11px] font-medium text-[#4B5C57] truncate">
          {thread.listing.title}
        </div>
        <div className="text-[10.5px] text-[#667570] truncate">
          {thread.lastMessage
            ? thread.lastMessage.kind === "OFFER"
              ? `Offer ${formatINR(thread.lastMessage.offerAmountInr ?? 0)} (${thread.lastMessage.offerStatus})`
              : thread.lastMessage.body
            : "Start conversation"}
        </div>
      </div>
    </button>
  );
}

export function ChatDrawer({
  openThreadIds,
  inboxOpen,
  focusRequest,
  onOpenThread,
  onCloseThread,
  onCloseInbox,
  onOpenInbox,
}: ChatDrawerProps) {
  const { user } = useApp();
  const [threads, setThreads] = useState<ThreadDTO[]>([]);
  const [loadingThreads, setLoadingThreads] = useState(false);
  const [minimizedIds, setMinimizedIds] = useState<string[]>([]);
  const [maxExpanded, setMaxExpanded] = useState<number>(2);
  const [isMobile, setIsMobile] = useState(false);
  const [activeMobileId, setActiveMobileId] = useState<string | null>(null);

  const loadThreads = useCallback(async () => {
    if (!user) return;
    setLoadingThreads(true);
    try {
      const res = await fetch("/api/chats", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setThreads(data.threads || []);
      }
    } finally {
      setLoadingThreads(false);
    }
  }, [user]);

  useEffect(() => {
    const syncViewport = () => {
      setMaxExpanded(getMaxExpandedWindows());
      setIsMobile(window.innerWidth < 640);
    };
    syncViewport();
    window.addEventListener("resize", syncViewport);
    return () => window.removeEventListener("resize", syncViewport);
  }, []);

  useEffect(() => {
    if (user && (inboxOpen || openThreadIds.length > 0)) {
      loadThreads();
    }
  }, [user, inboxOpen, openThreadIds.length, loadThreads]);

  // Keep minimizedIds clean when threads close
  useEffect(() => {
    setMinimizedIds((prev) => prev.filter((id) => openThreadIds.includes(id)));
  }, [openThreadIds]);

  // Focus / unminimize requested thread (e.g. clicking chat from dashboard or inbox)
  useEffect(() => {
    if (!focusRequest) return;
    const { threadId } = focusRequest;
    setActiveMobileId(threadId);
    setMinimizedIds((prev) => prev.filter((id) => id !== threadId));
  }, [focusRequest]);

  // Auto-select latest opened thread on mobile if active one closed
  useEffect(() => {
    if (activeMobileId && !openThreadIds.includes(activeMobileId)) {
      setActiveMobileId(openThreadIds[openThreadIds.length - 1] ?? null);
    }
  }, [openThreadIds, activeMobileId]);

  // Escape closes inbox if open, otherwise closes the most recent thread window
  useEffect(() => {
    if (!inboxOpen && openThreadIds.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (isMobile) {
        if (activeMobileId) {
          onCloseThread(activeMobileId);
        } else {
          onCloseInbox();
        }
        return;
      }
      if (inboxOpen) {
        onCloseInbox();
      } else if (openThreadIds.length > 0) {
        onCloseThread(openThreadIds[openThreadIds.length - 1]);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [
    inboxOpen,
    openThreadIds,
    isMobile,
    activeMobileId,
    onCloseInbox,
    onCloseThread,
  ]);

  if (!user || (!inboxOpen && openThreadIds.length === 0)) return null;

  const threadMap = new Map(threads.map((t) => [t.id, t]));

  const toggleMinimize = (threadId: string) => {
    setMinimizedIds((prev) =>
      prev.includes(threadId) ? prev.filter((id) => id !== threadId) : [...prev, threadId]
    );
  };

  // Mobile (<640px): strictly 1 full-screen window at a time
  if (isMobile) {
    if (activeMobileId && openThreadIds.includes(activeMobileId)) {
      return (
        <div className="fixed inset-0 z-50 flex">
          <FloatingChatWindow
            threadId={activeMobileId}
            thread={threadMap.get(activeMobileId) ?? null}
            onMinimize={() => onCloseThread(activeMobileId)}
            onClose={() => onCloseThread(activeMobileId)}
            onBackToInbox={() => {
              setActiveMobileId(null);
              onOpenInbox();
            }}
            onThreadsChanged={loadThreads}
          />
        </div>
      );
    }
    return (
      <div className="fixed inset-0 z-50 flex">
        <aside
          role="dialog"
          aria-label="Chats inbox"
          className="w-full h-[100dvh] bg-white flex flex-col overflow-hidden"
        >
          <div className="shrink-0 px-4 py-3 border-b border-[#E3E7DF] flex items-center justify-between gap-2">
            <h2 className="font-heading text-sm font-bold text-[#172522]">
              Chats &amp; Offers
            </h2>
            <div className="flex items-center gap-1.5">
              <Link
                href="/messages"
                onClick={onCloseInbox}
                className="text-xs font-semibold text-[#124E46] px-2 py-1 rounded-lg hover:bg-[#E9F1EE]"
              >
                Full view
              </Link>
              <button
                type="button"
                onClick={onCloseInbox}
                aria-label="Close inbox"
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#EFF2EB] text-[#53615D]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto">
            {loadingThreads && threads.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#667570]">
                Loading conversations...
              </div>
            ) : threads.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#667570]">
                No active chats yet. Open any listing and tap Chat with Seller.
              </div>
            ) : (
              threads.map((t) => (
                <InboxThreadRow
                  key={t.id}
                  thread={t}
                  isOpen={openThreadIds.includes(t.id)}
                  onSelect={() => {
                    onOpenThread(t.id);
                    setActiveMobileId(t.id);
                  }}
                />
              ))
            )}
          </div>
        </aside>
      </div>
    );
  }

  // Tablet / Desktop: each open thread gets its OWN floating box side-by-side!
  const reservedForInbox = inboxOpen ? 1 : 0;
  const maxChatSlots = Math.max(1, maxExpanded - reservedForInbox);

  const expandedCandidates = openThreadIds.filter((id) => !minimizedIds.includes(id));
  // Keep the most recently opened/focused windows expanded within viewport capacity
  const visibleChatIds = expandedCandidates.slice(-maxChatSlots);
  const overflowIds = expandedCandidates.slice(
    0,
    Math.max(0, expandedCandidates.length - maxChatSlots)
  );
  const pillIds = [
    ...overflowIds,
    ...openThreadIds.filter((id) => minimizedIds.includes(id)),
  ];

  const handleRestorePill = (threadId: string) => {
    setMinimizedIds((prev) => {
      const withoutTarget = prev.filter((id) => id !== threadId);
      const currentlyExpanded = openThreadIds.filter(
        (id) => id !== threadId && !withoutTarget.includes(id)
      );
      if (currentlyExpanded.length >= maxChatSlots) {
        const oldest = currentlyExpanded[0];
        return [...withoutTarget, oldest];
      }
      return withoutTarget;
    });
    // Re-focus so this thread becomes visible if it was in overflow
    onOpenThread(threadId);
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 flex items-end justify-end gap-3 p-4 pointer-events-none">
      {/* Minimized / Overflow Chat Pills */}
      {pillIds.length > 0 && (
        <div className="pointer-events-auto flex flex-col items-end gap-2 shrink-0">
          {pillIds.map((id) => {
            const t = threadMap.get(id);
            const label = t ? `@${t.otherUser.username}` : "Chat";
            return (
              <div
                key={id}
                className="flex items-center gap-1 rounded-full bg-[#124E46] text-white shadow-[0_8px_24px_rgba(18,78,70,0.28)] border border-white/15 pl-3 pr-1 py-1.5"
              >
                <button
                  type="button"
                  onClick={() => handleRestorePill(id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold pr-1 max-w-[160px] truncate"
                  aria-label={`Expand chat with ${label}`}
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0 text-[#B9EA66]" />
                  <span className="truncate">{label}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onCloseThread(id)}
                  aria-label={`Close chat with ${label}`}
                  className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-white/15 transition shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Independent Floating Chat Windows (1 box per conversation) */}
      {visibleChatIds.map((id) => (
        <FloatingChatWindow
          key={id}
          threadId={id}
          thread={threadMap.get(id) ?? null}
          onMinimize={() => toggleMinimize(id)}
          onClose={() => onCloseThread(id)}
          onThreadsChanged={loadThreads}
        />
      ))}

      {/* Compact Floating Inbox Launcher (clicking a thread spawns its own separate floater box) */}
      {inboxOpen && (
        <aside
          role="dialog"
          aria-label="Chats inbox"
          className="pointer-events-auto w-[300px] h-[min(460px,calc(100dvh-96px))] max-h-[calc(100dvh-96px)] bg-white rounded-2xl border border-[#E3E7DF] shadow-[0_12px_36px_rgba(18,78,70,0.18)] flex flex-col overflow-hidden shrink-0"
        >
          <div className="shrink-0 px-3.5 py-2.5 bg-white border-b border-[#E3E7DF] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-heading text-sm font-bold text-[#172522] leading-tight">
                Chats &amp; Offers
              </h2>
              <p className="text-[11px] text-[#667570] leading-tight">
                Click any chat to open its own box
              </p>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <Link
                href="/messages"
                onClick={onCloseInbox}
                title="Full view"
                aria-label="Open full inbox"
                className="w-7 h-7 rounded-full flex items-center justify-center text-[#124E46] hover:bg-[#E9F1EE] transition"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={onCloseInbox}
                aria-label="Close inbox"
                className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#EFF2EB] text-[#53615D] transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto">
            {loadingThreads && threads.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#667570]">
                Loading conversations...
              </div>
            ) : threads.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#667570]">
                No active chats yet. Open any listing and tap Chat with Seller.
              </div>
            ) : (
              threads.map((t) => (
                <InboxThreadRow
                  key={t.id}
                  thread={t}
                  isOpen={openThreadIds.includes(t.id)}
                  onSelect={() => onOpenThread(t.id)}
                />
              ))
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
