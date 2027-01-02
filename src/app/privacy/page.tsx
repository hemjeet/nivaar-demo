import Link from "next/link";
import type { Metadata } from "next";
import { CURRENT_TERMS_VERSION } from "@/lib/constants";

const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Nivaar Marketplace minimizes personal data, protects private contact details, and handles vehicle and property identifiers.",
  alternates: { canonical: "/privacy" },
  robots: IS_DEMO_MODE
    ? { index: false, follow: false }
    : { index: true, follow: true },
};

export default function PrivacyPage() {
  return (
    <div className="max-w-[760px] mx-auto px-4 py-10 space-y-6 text-[14px] text-[#4B5C57] leading-relaxed">
      <div className="space-y-1.5 border-b border-[#E3E7DF] pb-5">
        <h1 className="font-heading text-[28px] font-extrabold text-[#172522] tracking-tight">
          Privacy Policy
        </h1>
        <p className="text-[13px] text-[#667570]">
          Effective: January 2027 · Version {CURRENT_TERMS_VERSION}
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          1. Minimal Data Collection
        </h2>
        <p>
          To register on Nivaar Marketplace, we require only your{" "}
          <strong>Full Name</strong>, <strong>City</strong>,{" "}
          <strong>Email Address</strong>, and a <strong>Password</strong> (stored as a
          salted cryptographic hash). Mobile numbers and government ID documents are not
          required during signup.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          2. Private Contact Information
        </h2>
        <p>
          Your email address and any optional contact fields are{" "}
          <strong>never displayed publicly</strong> on listings, seller cards, or API
          responses. Buyers and sellers coordinate through Nivaar&apos;s in-app chat and
          structured offer flow.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          3. Email OTP, Sessions &amp; Consent Records
        </h2>
        <p>
          6-digit verification and password-reset codes are stored only as cryptographic
          hashes with strict expiry windows, attempt limits, and resend cooldowns.
          Resetting your password invalidates previously issued session tokens. We store
          explicit timestamps and the policy version ({CURRENT_TERMS_VERSION}) for your
          18+ age eligibility, individual end-user declaration, Terms of Service, and
          Privacy Policy confirmations.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          4. Vehicle, Property &amp; Identifier Privacy
        </h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Vehicles:</strong> We collect only the 2-letter RTO state code (e.g.{" "}
            <code>DL</code>, <code>MH</code>) for listing discovery. Full registration
            plates (including BH-series plates) and 17-character chassis/VIN numbers are
            blocked from public submission — please also obscure number plates in photos.
          </li>
          <li>
            <strong>Properties:</strong> Listings show city and broad locality only. Do
            not enter exact door/flat numbers, title deed copies, Aadhaar, or PAN numbers
            in public descriptions.
          </li>
          <li>
            <strong>Optional RERA IDs:</strong> Seller-declared RERA numbers are shown
            solely as self-declared text for buyer verification on official state RERA
            portals.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          5. Location Detection
        </h2>
        <p>
          When you browse or click detect location, your browser may share approximate
          city information via IP lookup or optional GPS coordinates sent strictly for
          reverse-geocoding to a city name (via OpenStreetMap Nominatim). Precise GPS
          coordinates are <strong>never stored</strong> in your account or listings.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          6. Uploaded Photos &amp; Invoices
        </h2>
        <p>
          Listing photos are publicly visible. If you optionally attach a purchase
          invoice, redact personal buyer names, addresses, phone numbers, and payment
          details before uploading — private invoice storage references are never exposed
          on public listing pages.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-[18px] font-bold text-[#172522]">
          7. Your Choices &amp; Deletion
        </h2>
        <p>
          You can update your name or city, remove listings, or request account deletion
          at any time by emailing{" "}
          <a
            href="mailto:support@nivaarmarketplace.in"
            className="font-semibold text-[#124B43] hover:underline"
          >
            support@nivaarmarketplace.in
          </a>
          .
        </p>
      </section>

      <div className="pt-4 border-t border-[#E3E7DF] flex flex-wrap gap-3 text-[13px]">
        <Link href="/terms" className="font-semibold text-[#124B43] hover:underline">
          Read Terms of Service →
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
