import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — Nivaar Marketplace",
  description:
    "How Nivaar Marketplace collects, protects, and minimizes personal information.",
};

export default function PrivacyPage() {
  return (
    <div className="max-w-[760px] mx-auto px-4 py-10 space-y-6 text-[14px] text-[#4B5C57] leading-relaxed">
      <div className="space-y-1.5 border-b border-[#E3E7DF] pb-5">
        <h1 className="font-heading text-[28px] font-extrabold text-[#172522] tracking-tight">
          Privacy Policy
        </h1>
        <p className="text-[13px] text-[#667570]">
          Effective: January 2027 · Version 2027-01
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          1. Minimal Data Collection
        </h2>
        <p>
          To create an account on Nivaar Marketplace, we only require your{" "}
          <strong>Full Name</strong>, <strong>City</strong>, <strong>Email Address</strong>,
          and a <strong>Password</strong> (stored securely as a salted hash). We do not
          require a mobile number or government ID during signup.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          2. Private Contact Information
        </h2>
        <p>
          Your email address and any optional contact details are{" "}
          <strong>never displayed publicly</strong> on listings, seller cards, or chat
          threads. Buyers and sellers communicate through Nivaar&apos;s in-app messaging
          and structured offers.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          3. Email OTP &amp; Security
        </h2>
        <p>
          6-digit verification and password reset codes are stored as cryptographic hashes
          with strict expiration, attempt limits, and resend cooldowns. We also record
          timestamps for your mandatory individual end-user, 18+ eligibility, Terms of
          Service, and Privacy Policy confirmations.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          4. Uploaded Photos &amp; Invoices
        </h2>
        <p>
          Listing photos are visible publicly. If you optionally attach a purchase invoice,
          always redact personal buyer details, addresses, and payment numbers first —
          private invoice references are never exposed on public listing pages.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          5. Your Choices &amp; Deletion
        </h2>
        <p>
          You can update your name or city, remove listings, or request account deletion
          at any time via the feedback widget or by emailing{" "}
          <strong className="text-[#172522]">support@nivaarmarketplace.in</strong>.
        </p>
      </section>

      <div className="pt-4 border-t border-[#E3E7DF] flex flex-wrap gap-3 text-[13px]">
        <Link href="/terms" className="font-semibold text-[#124B43] hover:underline">
          Read Terms of Service →
        </Link>
        <Link href="/" className="text-[#53615D] hover:text-[#172522]">
          Back to Marketplace
        </Link>
      </div>
    </div>
  );
}
