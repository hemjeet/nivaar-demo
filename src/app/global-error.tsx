"use client";

import { useEffect } from "react";

/**
 * Root-level error boundary catching crashes inside layout.tsx.
 * Logs error digest/name only — never leaks headers, cookies, PII, or stack traces.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global app error:", error.digest || error.name || "unknown");
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F7F8F4",
          color: "#172522",
          fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
          padding: "1rem",
        }}
      >
        <div
          style={{
            maxWidth: "420px",
            width: "100%",
            backgroundColor: "#FFFFFF",
            border: "1px solid #E3E7DF",
            borderRadius: "16px",
            padding: "2rem",
            textAlign: "center",
          }}
        >
          <h1 style={{ margin: "0 0 0.5rem", fontSize: "1.25rem", fontWeight: 800 }}>
            Something went wrong
          </h1>
          <p style={{ margin: "0 0 1rem", fontSize: "0.875rem", color: "#53615D" }}>
            We hit an unexpected issue loading Nivaar Marketplace. Please try again.
          </p>
          {error.digest && (
            <p style={{ margin: "0 0 1rem", fontSize: "0.75rem", color: "#667570" }}>
              Reference: {error.digest}
            </p>
          )}
          <div style={{ display: "flex", gap: "0.5rem", justifyContent: "center" }}>
            <button
              type="button"
              onClick={reset}
              style={{
                backgroundColor: "#124E46",
                color: "#FFFFFF",
                border: "none",
                borderRadius: "10px",
                padding: "0.625rem 1.25rem",
                fontWeight: 600,
                fontSize: "0.875rem",
                cursor: "pointer",
              }}
            >
              Try again
            </button>
            <a
              href="/"
              style={{
                backgroundColor: "#FFFFFF",
                color: "#124E46",
                border: "1.5px solid #124E46",
                borderRadius: "10px",
                padding: "0.625rem 1.25rem",
                fontWeight: 600,
                fontSize: "0.875rem",
                textDecoration: "none",
              }}
            >
              Home
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
