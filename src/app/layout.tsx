import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-outfit",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Nivaar — Verified Pre-Owned Electronics in Delhi NCR",
  description:
    "Hyperlocal, trust-first C2C marketplace exclusively for pre-owned electronics across Delhi, Gurugram, Noida, Greater Noida, Faridabad, and Ghaziabad.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  return (
    <html lang="en" className={outfit.variable}>
      <body className="min-h-screen flex flex-col bg-white text-[#2C2C2D]">
        <AppProvider>
          {isDemoMode && (
            <div className="bg-[#124943] text-white text-xs py-1.5 px-4 text-center font-medium">
              <span className="inline-block px-1.5 py-0.5 mr-2 rounded bg-[#b3e464] text-[#124943] font-extrabold text-[10px] uppercase tracking-wide">
                Demo
              </span>
              Preview sandbox with sample NCR listings &amp; one-click demo accounts — not for real transactions.
            </div>
          )}
          <Navbar />
          <main className="flex-1 w-full">{children}</main>
          <footer className="border-t border-[#F0F1F1] bg-[#FAFAFB] py-8 mt-14">
            <div className="max-w-[1240px] mx-auto px-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#73767C]">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5 font-bold text-[#2C2C2D]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/brand/nivaar-logo.png"
                    alt="nivaar"
                    width={740}
                    height={174}
                    className="h-5 w-auto object-contain"
                  />
                  <span className="text-[#73767C] font-medium">
                    — Trust-First Electronics Marketplace
                  </span>
                </div>
                <div>
                  Delhi · Gurugram · Noida · Greater Noida · Faridabad · Ghaziabad
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <span>Never pay advance UPI tokens or scan QR codes.</span>
                <span className="font-semibold text-[#008F6F]">
                  Meet at CCTV-covered Metro &amp; Mall zones.
                </span>
              </div>
            </div>
          </footer>
        </AppProvider>
      </body>
    </html>
  );
}
