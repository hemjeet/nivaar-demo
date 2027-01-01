export type VerificationTierId = "email" | "sms" | "identity";

export interface VerificationTierConfig {
  id: VerificationTierId;
  label: string;
  provider: string;
  status: "active" | "simulated" | "planned";
  requiredForMvp: boolean;
  summary: string;
  badgeLabel: string;
}

/**
 * Extensible verification provider registry.
 * Email OTP is the sole required verification tier for the MVP.
 * MSG91 SMS OTP and authorized Aadhaar/DigiLocker checks can be turned on
 * later without changing the core User schema or marketplace gates.
 */
export function getVerificationTiers(): VerificationTierConfig[] {
  const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  const hasResend = Boolean(process.env.RESEND_API_KEY) && !isDemo;
  const hasMsg91 = Boolean(process.env.MSG91_AUTH_KEY) && !isDemo;
  const hasDigilocker =
    Boolean(process.env.CASHFREE_CLIENT_ID && process.env.CASHFREE_CLIENT_SECRET) &&
    !isDemo;

  return [
    {
      id: "email",
      label: "Email OTP Verification",
      provider: hasResend ? "Resend" : "Simulated (Demo / Dev)",
      status: hasResend ? "active" : "simulated",
      requiredForMvp: true,
      summary:
        "Confirms you control your email inbox. Required to post listings and chat. Does not confirm government identity.",
      badgeLabel: "Email Verified",
    },
    {
      id: "sms",
      label: "Mobile SMS OTP",
      provider: "MSG91",
      status: hasMsg91 ? "active" : "planned",
      requiredForMvp: false,
      summary:
        "Planned optional add-on for Indian mobile number confirmation once DLT template onboarding completes.",
      badgeLabel: "Phone Verified",
    },
    {
      id: "identity",
      label: "Government ID (Aadhaar / DigiLocker)",
      provider: hasDigilocker ? "DigiLocker" : "DigiLocker (Planned)",
      status: hasDigilocker ? "active" : "planned",
      requiredForMvp: false,
      summary:
        "Optional future trust badge via authorized DigiLocker consent. Not required during MVP and disabled in the public demo.",
      badgeLabel: "ID Verified",
    },
  ];
}
