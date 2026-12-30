import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Nivaar NCR — Verified Pre-Owned Electronics in Delhi NCR",
  description:
    "Hyperlocal, trust-first C2C marketplace exclusively for pre-owned electronics across Delhi, Gurugram, Noida, Greater Noida, Faridabad, and Ghaziabad.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-white text-[#2C2C2D]">
        <AppProvider>
          <Navbar />
          <main className="flex-1 w-full">{children}</main>
          <footer className="border-t border-[#F0F1F1] bg-[#FAFAFB] py-8 mt-14">
            <div className="max-w-[1240px] mx-auto px-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#73767C]">
              <div className="space-y-1">
                <div className="font-bold text-[#2C2C2D]">
                  Nivaar NCR — Trust-First Electronics Marketplace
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
