"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Send } from "lucide-react";
import { QUICK_CHAT_MESSAGES, formatINR, timeAgo } from "@/lib/constants";
import type { MessageDTO, ThreadDTO } from "@/lib/types";
import { useApp } from "@/components/AppProvider";

export default function MessagesPage() {
  const { user, authLoading, openAuthModal, showToast } = useApp();
  const [threads, setThreads] = useState<ThreadDTO[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [draft, setDraft] = useState("");
  const [offerAmt, setOfferAmt] = useState("");
  const [showOffer, setShowOffer] = useState(false);

  const loadThreads = useCallback(async () => {
    if (!user) return;
    const res = await fetch("/api/chats", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setThreads(data.threads || []);
      setActiveId((prev) => prev || data.threads?.[0]?.id || null);
    }
  }, [user]);

  const loadMessages = useCallback(async (threadId: string) => {
    const res = await fetch(`/api/chats/${threadId}/messages`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages || []);
    }
  }, []);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    if (!activeId) return;
    loadMessages(activeId);
    const id = setInterval(() => loadMessages(activeId), 4000);
    return () => clearInterval(id);
  }, [activeId, loadMessages]);

  const activeThread = threads.find((t) => t.id === activeId) || null;

  const sendMsg = async (text: string) => {
    if (!activeId || !text.trim()) return;
    try {
      const res = await fetch(`/api/chats/${activeId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: text.trim(), kind: "TEXT" }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setMessages((p) => [...p, data.message]);
        setDraft("");
        loadThreads();
      } else {
        showToast(data.error || "Message failed to send");
      }
    } catch {
      showToast("Network error — message not sent");
    }
  };

  const sendOffer = async () => {
    if (!activeId || !activeThread) return;
    const amt = Number(offerAmt);
    if (!amt || amt < 100) {
      showToast("Enter a valid offer amount of at least ₹100");
      return;
    }
    try {
      const res = await fetch(`/api/chats/${activeId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: activeThread.listing.meetupZone
            ? `Offer: ${formatINR(amt)} for meetup at ${activeThread.listing.meetupZone}`
            : `Offer: ${formatINR(amt)} (${activeThread.listing.city})`,
          kind: "OFFER",
          offerAmountInr: amt,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setMessages((p) => [...p, data.message]);
        setShowOffer(false);
        showToast(`Offer ${formatINR(amt)} sent`);
        loadThreads();
      } else {
        showToast(data.error || "Could not send offer");
      }
    } catch {
      showToast("Network error — offer not sent");
    }
  };

  const respondOffer = async (msgId: string, status: "ACCEPTED" | "DECLINED") => {
    try {
      const res = await fetch(`/api/offers/${msgId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && activeId) {
        loadMessages(activeId);
        loadThreads();
        showToast(`Offer ${status.toLowerCase()}`);
      } else {
        showToast(data.error || "Could not update offer");
      }
    } catch {
      showToast("Network error — please retry");
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-[1100px] mx-auto px-4 py-16 text-center text-xs text-[#73767C]">
        Loading inbox...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#141414]">Inbox &amp; Offers</h1>
        <p className="text-xs text-[#57585A]">
          Sign in to view your buyer–seller conversations and structured offers.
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
    <div className="max-w-[1160px] mx-auto px-4 py-6">
      <div className="rounded-xl border border-[#E5E7EB] overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[560px] bg-white">
        {/* Threads list */}
        <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#F0F1F1]">
          <div className="px-4 py-3.5 border-b border-[#F0F1F1] font-bold text-sm text-[#141414]">
            Messages ({threads.length})
          </div>
          {threads.length === 0 ? (
            <div className="p-6 text-xs text-[#73767C]">No conversations yet.</div>
          ) : (
            threads.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveId(t.id)}
                className={`w-full px-4 py-3.5 flex items-center gap-3 text-left border-b border-[#F5F6F8] transition ${
                  t.id === activeId ? "bg-[#F5F6F8]" : "hover:bg-[#FAFAFB]"
                }`}
              >
                <div className="w-11 h-11 rounded-md bg-[#E5E7EB] overflow-hidden shrink-0 flex items-center justify-center text-xs font-bold text-[#57585A]">
                  {t.listing.photos[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={t.listing.photos[0]}
                      alt={t.listing.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    t.otherUser.avatarInitials
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-2 text-xs">
                    <span className="font-bold text-[#141414] truncate">
                      {t.otherUser.name}
                    </span>
                    <span className="text-[#73767C] shrink-0">
                      {t.lastMessage ? timeAgo(t.lastMessage.createdAt) : ""}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-[#2C2C2D] truncate">
                    {t.listing.title}
                  </div>
                  <div className="text-xs text-[#73767C] truncate">
                    {t.lastMessage
                      ? t.lastMessage.kind === "OFFER"
                        ? `Offer ${formatINR(t.lastMessage.offerAmountInr ?? 0)} (${t.lastMessage.offerStatus})`
                        : t.lastMessage.body
                      : "Start chatting"}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Thread view */}
        <div className="md:col-span-8 flex flex-col">
          {activeThread ? (
            <>
              <div className="px-4 py-3 border-b border-[#F0F1F1] flex flex-wrap items-center justify-between gap-3 bg-white">
                <Link
                  href={`/listings/${activeThread.listing.id}`}
                  className="min-w-0"
                >
                  <div className="font-bold text-sm text-[#141414] truncate">
                    {activeThread.listing.title}
                  </div>
                  <div className="text-xs text-[#57585A] tabular-nums">
                    {formatINR(activeThread.listing.priceInr)} ·{" "}
                    {activeThread.listing.meetupZone || activeThread.listing.city}
                  </div>
                </Link>
                {activeThread.listing.status === "ACTIVE" &&
                activeThread.listing.negotiable !== false ? (
                  <button
                    onClick={() => {
                      setOfferAmt(
                        String(Math.round((activeThread.listing.priceInr * 0.94) / 500) * 500)
                      );
                      setShowOffer((v) => !v);
                    }}
                    className="brand-btn px-4 py-1.5 rounded-md text-xs font-bold"
                  >
                    Make Offer
                  </button>
                ) : (
                  <span className="px-2.5 py-1 rounded-md bg-[#EFF2EB] text-[#53615D] text-[11px] font-medium shrink-0">
                    {activeThread.listing.status !== "ACTIVE"
                      ? activeThread.listing.status
                      : "Firm Price"}
                  </span>
                )}
              </div>

              {showOffer && (
                <div className="px-4 py-2.5 bg-[#EAF8F4] border-b border-[#008F6F]/20 flex gap-2">
                  <input
                    type="number"
                    value={offerAmt}
                    onChange={(e) => setOfferAmt(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded bg-white border border-[#008F6F]/40 text-xs font-bold tabular-nums"
                  />
                  <button
                    onClick={sendOffer}
                    className="brand-btn px-4 py-1.5 rounded text-xs font-bold"
                  >
                    Send ₹ Offer
                  </button>
                </div>
              )}

              <div className="px-4 py-2 bg-amber-50 border-b border-amber-200/80 text-xs text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                <span>
                  Inspect the item or property and verify documents in person before
                  paying. Never scan QR codes or send advance UPI tokens.
                </span>
              </div>

              <div className="flex-1 p-4 space-y-3 bg-[#FAFAFB] overflow-y-auto max-h-[420px]">
                {messages.map((m) => {
                  const mine = m.senderId === user.id;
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
                    const isSeller = activeThread.sellerId === user.id;
                    return (
                      <div
                        key={m.id}
                        className={`${
                          mine ? "ml-auto" : "mr-auto"
                        } max-w-[270px] rounded-xl bg-white border border-[#008F6F]/50 p-3.5 shadow-sm text-xs space-y-1.5`}
                      >
                        <div className="flex justify-between font-bold">
                          <span className="text-[#00664F]">OFFER</span>
                          <span>{m.offerStatus}</span>
                        </div>
                        <div className="text-lg font-extrabold tabular-nums">
                          {formatINR(m.offerAmountInr ?? 0)}
                        </div>
                        <div className="text-[#57585A]">{m.body}</div>
                        {m.offerStatus === "PENDING" && isSeller && (
                          <div className="flex gap-2 pt-1.5">
                            <button
                              onClick={() => respondOffer(m.id, "ACCEPTED")}
                              className="brand-btn px-3 py-1 rounded font-bold"
                            >
                              Accept
                            </button>
                            <button
                              onClick={() => respondOffer(m.id, "DECLINED")}
                              className="px-3 py-1 rounded border border-[#D7D9DB] font-semibold"
                            >
                              Decline
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  }
                  return (
                    <div key={m.id} className="space-y-1">
                      <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[78%] px-3.5 py-2 rounded-2xl text-xs ${
                            mine
                              ? "bg-[#124E46] text-white"
                              : "bg-white border border-[#E3E7DF] text-[#172522]"
                          }`}
                        >
                          {m.body}
                        </div>
                      </div>
                      {m.scamFlagged && (
                        <div className="text-xs bg-rose-50 border border-rose-200 text-rose-800 rounded px-2.5 py-1">
                          Anti-scam warning: QR / advance-payment keyword detected.
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="px-3 py-2 border-t border-[#F0F1F1] flex gap-1.5 overflow-x-auto scrollbar-none bg-white">
                {QUICK_CHAT_MESSAGES.map((txt) => (
                  <button
                    key={txt}
                    onClick={() => sendMsg(txt)}
                    className="px-3 py-1 rounded-full bg-[#F5F6F8] hover:bg-[#EAF8F4] text-xs font-medium text-[#2C2C2D] whitespace-nowrap"
                  >
                    {txt}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMsg(draft);
                }}
                className="p-3 border-t border-[#F0F1F1] flex gap-2 bg-white"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 px-4 py-2 rounded-full bg-[#F5F6F8] text-xs focus:outline-none"
                />
                <button
                  type="submit"
                  className="brand-btn px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-10 text-xs text-[#73767C]">
              Select a conversation on the left to start chatting.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
