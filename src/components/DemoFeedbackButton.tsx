"use client";

import { useState } from "react";
import { MessageSquarePlus, X } from "lucide-react";

const USE_INTERNAL_FEEDBACK =
  process.env.NEXT_PUBLIC_ENABLE_INTERNAL_FEEDBACK === "true" ||
  process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export function DemoFeedbackButton() {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<"bug" | "ux" | "feature" | "other">("ux");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  // In production, route feedback directly via email while keeping internal DB feedback dev/demo-only
  if (!USE_INTERNAL_FEEDBACK) {
    return (
      <a
        href="mailto:support@nivaarmarketplace.in?subject=Nivaar%20Marketplace%20Feedback"
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#124B43] hover:underline"
      >
        <MessageSquarePlus className="w-4 h-4" />
        Share Feedback
      </a>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, message, contact }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit feedback.");
        return;
      }
      setDone(true);
      setMessage("");
      setContact("");
    } catch {
      setError("Network error. Please retry.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setDone(false);
          setError("");
          setOpen(true);
        }}
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#124B43] hover:underline"
      >
        <MessageSquarePlus className="w-4 h-4" />
        Share Feedback
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="w-full max-w-md card-surface shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EFF2EB] flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-[#172522]">
                Share Feedback
              </h2>
              <button
                type="button"
                aria-label="Close feedback modal"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#EFF2EB]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {done ? (
              <div className="p-6 text-center space-y-3 text-[13px]">
                <div className="font-heading font-bold text-base text-[#124B43]">
                  Thanks for helping improve Nivaar!
                </div>
                <p className="text-[#4B5C57]">
                  Your feedback has been recorded for review.
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="brand-btn px-5 py-2 rounded-[10px]"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-[13px]">
                <label className="block space-y-1">
                  <span className="font-semibold text-[#172522]">Topic</span>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as "bug" | "ux" | "feature" | "other")
                    }
                    className="input-field"
                  >
                    <option value="ux">Design &amp; usability</option>
                    <option value="bug">Bug or broken flow</option>
                    <option value="feature">Suggestion</option>
                    <option value="other">Other</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-[#172522]">
                    Feedback <span className="text-rose-600">*</span>
                  </span>
                  <textarea
                    required
                    minLength={10}
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="What worked well, or what felt confusing or broken?"
                    className="input-field"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-[#172522]">
                    Contact email (optional)
                  </span>
                  <input
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="you@example.com"
                    className="input-field"
                  />
                </label>
                {error && (
                  <div className="p-2.5 rounded-[10px] bg-rose-50 border border-rose-200 text-rose-800">
                    {error}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full brand-btn py-2.5 rounded-[10px] text-[14px]"
                >
                  {submitting ? "Sending..." : "Send Feedback"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
