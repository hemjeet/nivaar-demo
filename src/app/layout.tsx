import type { Metadata } from "next";
import { Inter, Manrope } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";
import { DemoFeedbackButton } from "@/components/DemoFeedbackButton";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const APP_BASE_URL = (
  process.env.NEXT_PUBLIC_APP_URL || "https://www.nivaarmarketplace.in"
).replace(/\/+$/, "");
const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const metadata: Metadata = {
  metadataBase: new URL(APP_BASE_URL),
  title: {
    default: "Nivaar Marketplace — Direct-Owner Marketplace in India",
    template: "%s | Nivaar Marketplace",
  },
  description:
    "Hyperlocal, direct-owner C2C marketplace across India for electronics, furniture, vehicles, and properties. Email-verified owners, zero dealers, zero promoted ads.",
  openGraph: {
    type: "website",
    siteName: "Nivaar Marketplace",
    title: "Nivaar Marketplace — Direct-Owner Marketplace in India",
    description:
      "Buy and sell electronics, furniture, vehicles, and properties directly with email-verified individual owners across India.",
    url: APP_BASE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: "Nivaar Marketplace — Direct-Owner Marketplace in India",
    description:
      "Direct-owner marketplace across India for electronics, furniture, vehicles, and properties.",
  },
  robots: IS_DEMO_MODE
    ? { index: false, follow: false }
    : { index: true, follow: true },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  return (
    <html lang="en" className={`${manrope.variable} ${inter.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#F7F8F4] text-[#172522]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-[#124B43] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
        >
          Skip to main content
        </a>
        <AppProvider>
          <div className="sticky top-0 z-30">
            {isDemoMode && (
              <div className="bg-[#124B43] text-white text-[12px] leading-snug py-1.5 px-3 text-center font-medium border-b border-[#0D3832]">
                <span className="inline-block px-1.5 py-0.5 mr-1.5 rounded bg-[#B9EA66] text-[#124B43] font-bold text-[10px] uppercase tracking-wide align-middle">
                  Demo
                </span>
                <span>
                  Sample listings, simulated verification &amp; prices — preview only.
                </span>
              </div>
            )}
            <Navbar />
          </div>
          <main id="main-content" className="flex-1 w-full">{children}</main>
          <footer className="border-t border-[#E3E7DF] bg-white py-8 mt-14">
            <div className="max-w-[1240px] mx-auto px-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 text-[13px] text-[#53615D]">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5 text-[#172522]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/brand/nivaar-logo.png"
                    alt="Nivaar Marketplace"
                    width={900}
                    height={252}
                    className="h-7 w-auto object-contain"
                  />
                  <span className="text-[#53615D] font-normal">
                    — Direct-owner marketplace across India
                  </span>
                </div>
                <div>
                  Electronics · Furniture &amp; Home · Vehicles · Properties
                </div>
                <div className="text-[12px] text-[#667570]">
                  Delhi NCR · Mumbai · Bengaluru · Hyderabad · Pune · Chennai · Kolkata &amp; more
                </div>
              </div>

              <nav
                aria-label="Footer navigation"
                className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-medium text-[#172522]"
              >
                <a href="/#marketplace-feed" className="hover:text-[#124B43]">
                  Explore
                </a>
                <a href="/sell" className="hover:text-[#124B43]">
                  Post a Listing
                </a>
                <a href="/verify" className="hover:text-[#124B43]">
                  Trust &amp; Verify
                </a>
                <a href="/messages" className="hover:text-[#124B43]">
                  Messages
                </a>
                <a href="/terms" className="hover:text-[#124B43]">
                  Terms
                </a>
                <a href="/privacy" className="hover:text-[#124B43]">
                  Privacy
                </a>
                <DemoFeedbackButton />
              </nav>

              <div className="flex flex-col md:items-end gap-1 text-[12px]">
                <span>Never pay advance UPI tokens or scan QR codes to receive money.</span>
                <span className="font-semibold text-[#124B43]">
                  Inspect in person and verify documents before paying.
                </span>
              </div>
            </div>
          </footer>
        </AppProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
