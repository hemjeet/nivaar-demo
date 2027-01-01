import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service — Nivaar Marketplace",
  description:
    "Terms and eligibility rules for buying and selling pre-owned electronics on Nivaar Marketplace.",
};

export default function TermsPage() {
  return (
    <div className="max-w-[760px] mx-auto px-4 py-10 space-y-6 text-[14px] text-[#4B5C57] leading-relaxed">
      <div className="space-y-1.5 border-b border-[#E3E7DF] pb-5">
        <h1 className="font-heading text-[28px] font-extrabold text-[#172522] tracking-tight">
          Terms of Service
        </h1>
        <p className="text-[13px] text-[#667570]">
          Effective: January 2027 · Version 2027-01
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          1. Eligibility &amp; End-User Rule
        </h2>
        <p>
          You must be <strong>18 years or older</strong> to create an account, post
          listings, message other users, or participate in in-person exchanges on Nivaar
          Marketplace. Accounts are strictly for <strong>individual end-users</strong> —
          commercial dealers, shops, brokers, and resellers are not permitted.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          2. Email Verification
        </h2>
        <p>
          A valid, verified email address is required before posting a gadget or messaging
          sellers. The <strong>Email Verified</strong> badge confirms control of an email
          inbox only and does <strong>not</strong> represent government identity verification.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          3. Listing Standards &amp; Fair Limits
        </h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>Each account may hold up to 3 active listings at a time.</li>
          <li>
            Listings must include at least 2 clear, original photos of the actual item and
            accurate condition, defect, and repair disclosures.
          </li>
          <li>
            Duplicate posts, spam, misleading prices, prohibited items, or embedded phone
            numbers/external payment links may be held or removed by moderation.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          4. In-Person Transactions &amp; Safety
        </h2>
        <p>
          Nivaar Marketplace does not hold escrow, process payments, or guarantee the
          condition of any listed device during the MVP. Always meet in CCTV-covered
          public exchange zones (such as Metro stations or malls), inspect the device and
          matching serial/invoice in person before paying, and never scan QR codes or send
          advance UPI tokens.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          5. Account Moderation
        </h2>
        <p>
          We may suspend accounts or remove listings that violate these terms, show
          dealer/broker patterns, or generate credible scam or spam reports.
        </p>
      </section>

      <div className="pt-4 border-t border-[#E3E7DF] flex flex-wrap gap-3 text-[13px]">
        <Link href="/privacy" className="font-semibold text-[#124B43] hover:underline">
          Read Privacy Policy →
        </Link>
        <Link href="/" className="text-[#53615D] hover:text-[#172522]">
          Back to Marketplace
        </Link>
      </div>
    </div>
  );
}
