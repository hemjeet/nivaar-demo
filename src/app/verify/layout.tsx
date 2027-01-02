import type { Metadata } from "next";

const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const metadata: Metadata = {
  title: "Trust & Verification",
  description:
    "How email verification works on Nivaar Marketplace and what the Email Verified badge does and does not confirm.",
  alternates: { canonical: "/verify" },
  robots: IS_DEMO_MODE
    ? { index: false, follow: false }
    : { index: true, follow: true },
};

export default function VerifyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
