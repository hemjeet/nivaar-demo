import Link from "next/link";
import type { Metadata } from "next";
import { CURRENT_TERMS_VERSION } from "@/lib/constants";
import { loadFullMarketplaceConfig, TRANSACTION_LABELS } from "@/lib/marketplaceConfig";

export const dynamic = "force-dynamic";

const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms, per-vertical listing limits, eligibility rules, and verification disclosures for Nivaar Marketplace.",
  alternates: { canonical: "/terms" },
  robots: IS_DEMO_MODE
    ? { index: false, follow: false }
    : { index: true, follow: true },
};

const FALLBACK_VERTICALS = [
  {
    id: "electronics",
    label: "Electronics",
    maxActiveListings: 3,
    minPhotos: 2,
    transactionTypes: ["SALE"],
  },
  {
    id: "furniture-home",
    label: "Furniture & Home",
    maxActiveListings: 5,
    minPhotos: 2,
    transactionTypes: ["SALE"],
  },
  {
    id: "vehicles",
    label: "Vehicles",
    maxActiveListings: 2,
    minPhotos: 2,
    transactionTypes: ["SALE"],
  },
  {
    id: "properties",
    label: "Properties",
    maxActiveListings: 2,
    minPhotos: 2,
    transactionTypes: ["SALE", "RENT", "LEASE", "PG"],
  },
];

export default async function TermsPage() {
  let verticalRows = FALLBACK_VERTICALS;
  try {
    const cfg = await loadFullMarketplaceConfig();
    const visible = cfg.verticals.filter((v) => v.isEnabled && v.rolloutStage === "public");
    if (visible.length > 0) {
      verticalRows = visible.map((v) => ({
        id: v.id,
        label: v.label,
        maxActiveListings: v.maxActiveListings,
        minPhotos: v.minPhotos,
        transactionTypes: v.transactionTypes,
      }));
    }
  } catch {
    // Fallback preserves accurate documented defaults if DB is momentarily unavailable.
  }

  return (
    <div className="max-w-[760px] mx-auto px-4 py-10 space-y-6 text-[14px] text-[#4B5C57] leading-relaxed">
      <div className="space-y-1.5 border-b border-[#E3E7DF] pb-5">
        <h1 className="font-heading text-[28px] font-extrabold text-[#172522] tracking-tight">
          Terms of Service
        </h1>
        <p className="text-[13px] text-[#667570]">
          Effective: January 2027 · Version {CURRENT_TERMS_VERSION}
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          1. Eligibility &amp; Individual End-User Rule
        </h2>
        <p>
          You must be <strong>18 years or older</strong> to create an account, post
          listings, send messages or offers, or participate in exchanges on Nivaar
          Marketplace. Accounts are strictly for <strong>individual end-users</strong> —
          commercial dealers, showrooms, brokers, agencies, and resellers are not permitted.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          2. Email Verification Scope
        </h2>
        <p>
          A verified email address is required before posting a listing, messaging
          other users, or submitting offers. The <strong>Email Verified</strong> badge
          confirms control of an email inbox only. It does <strong>not</strong> represent
          government identity verification, vehicle ownership verification, title
          verification, or RERA certification.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          3. Supported Verticals, Transaction Types &amp; Active Limits
        </h2>
        <p>
          Active listing limits are enforced server-side per marketplace vertical.
          Currently configured limits and supported transaction types are:
        </p>
        <div className="overflow-x-auto rounded-xl border border-[#E3E7DF] bg-white">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#F7F8F4] text-[#172522] border-b border-[#E3E7DF]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Vertical</th>
                <th className="px-4 py-2.5 font-semibold">Active Limit / User</th>
                <th className="px-4 py-2.5 font-semibold">Min Photos</th>
                <th className="px-4 py-2.5 font-semibold">Supported Transactions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF2EB]">
              {verticalRows.map((v) => (
                <tr key={v.id}>
                  <td className="px-4 py-2.5 font-medium text-[#172522]">{v.label}</td>
                  <td className="px-4 py-2.5 tabular-nums">{v.maxActiveListings} active</td>
                  <td className="px-4 py-2.5 tabular-nums">{v.minPhotos} photos</td>
                  <td className="px-4 py-2.5">
                    {v.transactionTypes
                      .map((tx) => TRANSACTION_LABELS[tx] || tx)
                      .join(", ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            All listings must include clear, original photos of the actual item,
            vehicle, or property and accurate condition, defect, and repair disclosures.
          </li>
          <li>
            Duplicate posts, spam, misleading pricing, prohibited goods, embedded phone
            numbers, or external payment links may be held or removed by moderation.
          </li>
          <li>
            Do not post full vehicle registration plates, 17-character chassis/VIN
            numbers, exact flat/house numbers, Aadhaar, PAN, or unredacted personal
            documents in public fields or photos.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          4. Seller Declarations vs. Independently Verified Facts
        </h2>
        <p>
          Attributes shown on listings — including <strong>Invoice Declared</strong>,
          warranty notes, condition grades, repair history, vehicle ownership / RC status,
          and <strong>RERA IDs</strong> for properties — are{" "}
          <strong>seller-declared only</strong>. Nivaar Marketplace does not
          independently authenticate invoices, serial numbers, registration certificates,
          title deeds, or RERA registrations during the MVP.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          5. Intermediary Role, Transactions &amp; Due Diligence
        </h2>
        <p>
          Nivaar Marketplace acts strictly as an online intermediary venue. We do not hold
          escrow, process payments, broker deals, or guarantee any listed item, vehicle,
          or property. Never send advance UPI tokens, deposits, or QR payments before
          inspecting in person:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Electronics &amp; Furniture:</strong> Meet in a well-lit, CCTV-covered
            public space and inspect physical condition, functionality, and invoice details
            before paying.
          </li>
          <li>
            <strong>Vehicles:</strong> Inspect in daylight, confirm RC/insurance/PUC and
            service records directly with official authorities (e.g. Parivahan/Vahan), and
            complete statutory ownership transfer (Form 29/30) upon payment.
          </li>
          <li>
            <strong>Properties (Sale, Rent, Lease &amp; PG):</strong> Visit the premises
            in person, verify ownership/landlord authority, title deeds, encumbrance
            records, and any RERA registration independently, and execute a formal written
            agreement before transferring rent, security deposit, or sale consideration.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          6. Policy Updates &amp; Moderation
        </h2>
        <p>
          When material updates are published (such as this multi-vertical version{" "}
          <strong>{CURRENT_TERMS_VERSION}</strong>), existing accounts are prompted to
          review and explicitly confirm the updated policies — we do not silently record
          acceptance on your behalf. We may hold, remove, or suspend listings or accounts
          that violate these terms, display dealer/broker patterns, or attract credible
          fraud or spam reports.
        </p>
      </section>

      <div className="pt-4 border-t border-[#E3E7DF] flex flex-wrap gap-3 text-[13px]">
        <Link href="/privacy" className="font-semibold text-[#124B43] hover:underline">
          Read Privacy Policy →
        </Link>
        <Link href="/verify" className="font-semibold text-[#124B43] hover:underline">
          Verification &amp; Trust →
        </Link>
        <Link href="/" className="text-[#53615D] hover:text-[#172522]">
          Back to Marketplace
        </Link>
      </div>
    </div>
  );
}
