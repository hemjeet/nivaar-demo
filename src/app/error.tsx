"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log error digest/name only — avoid printing user data or raw stack traces.
    console.error("Route render error:", error.digest || error.name || "unknown");
  }, [error]);

  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
      <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-700 flex items-center justify-center mx-auto">
        <AlertTriangle className="w-6 h-6" aria-hidden="true" />
      </div>
      <h1 className="font-heading text-2xl font-extrabold text-[#172522]">
        Something went wrong
      </h1>
      <p className="text-[14px] text-[#53615D]">
        We hit an unexpected issue while loading this page. Please try again.
      </p>
      {error.digest && (
        <p className="text-[11px] font-mono text-[#667570]">
          Reference: {error.digest}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
        <button
          type="button"
          onClick={reset}
          className="brand-btn px-5 py-2.5 rounded-[10px] text-[13px] font-semibold inline-flex items-center gap-1.5"
        >
          <RotateCcw className="w-4 h-4" />
          Try again
        </button>
        <Link
          href="/"
          className="brand-outline px-5 py-2.5 rounded-[10px] text-[13px] font-semibold"
        >
          Back to Marketplace
        </Link>
      </div>
    </div>
  );
}
