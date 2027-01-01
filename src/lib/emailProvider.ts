import crypto from "crypto";
import { renderOtpEmail } from "./emailTemplates";

const OTP_SECRET =
  process.env.EMAIL_OTP_SECRET ||
  process.env.AUTH_SECRET ||
  "nivaar-local-email-otp-secret-change-in-production-32chars";

export const EMAIL_OTP_LENGTH = 6;
export const EMAIL_OTP_EXPIRES_MINUTES = 10;
export const EMAIL_OTP_RESEND_COOLDOWN_SEC = 60;
export const EMAIL_OTP_MAX_ATTEMPTS = 5;
export const EMAIL_OTP_MAX_SENDS_PER_WINDOW = 5;
export const EMAIL_OTP_WINDOW_SEC = 15 * 60;

export function generateOtpCode(): string {
  // Cryptographically random 6-digit numeric OTP (100000..999999)
  return crypto.randomInt(100000, 1000000).toString();
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export type EmailOtpPurpose = "verify" | "reset";

export function hashEmailOtp(
  email: string,
  code: string,
  purpose: EmailOtpPurpose = "verify"
): string {
  const cleanEmail = normalizeEmail(email);
  const payload =
    purpose === "reset"
      ? `reset:${cleanEmail}:${code.trim()}`
      : `${cleanEmail}:${code.trim()}`;
  return crypto.createHmac("sha256", OTP_SECRET).update(payload).digest("hex");
}

export function verifyEmailOtpHash(
  email: string,
  code: string,
  expectedHash: string,
  purpose: EmailOtpPurpose = "verify"
): boolean {
  const actual = Buffer.from(hashEmailOtp(email, code, purpose), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export type EmailDeliveryMode = "resend" | "simulated";

export function isSimulatedEmailMode(): boolean {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") return true;
  if (!process.env.RESEND_API_KEY) return true;
  return false;
}

export function getEmailProviderMode(): EmailDeliveryMode {
  return isSimulatedEmailMode() ? "simulated" : "resend";
}

/**
 * Only expose simulated OTP codes in the public demo sandbox or non-production
 * local/test environments. Never return raw OTPs in a real production build
 * when RESEND_API_KEY is missing!
 */
export function canExposeSimulatedOtp(): boolean {
  return (
    process.env.NEXT_PUBLIC_DEMO_MODE === "true" ||
    process.env.NODE_ENV !== "production"
  );
}

export interface SendEmailOtpResult {
  ok: boolean;
  mode: EmailDeliveryMode;
  demoCode?: string;
  error?: string;
}

export async function sendEmailOtp(params: {
  to: string;
  code: string;
  recipientName?: string;
  purpose?: EmailOtpPurpose;
}): Promise<SendEmailOtpResult> {
  const to = normalizeEmail(params.to);
  const mode = getEmailProviderMode();
  const purpose: EmailOtpPurpose = params.purpose || "verify";

  if (mode === "simulated") {
    return {
      ok: true,
      mode: "simulated",
      ...(canExposeSimulatedOtp() ? { demoCode: params.code } : {}),
    };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from =
    process.env.RESEND_FROM_EMAIL || "Nivaar <verify@nivaar.in>";

  if (!apiKey) {
    return {
      ok: false,
      mode: "resend",
      error: "Email delivery provider is not configured on the server.",
    };
  }

  const { subject, text, html } = renderOtpEmail({
    purpose,
    code: params.code,
    recipientName: params.recipientName,
    expiresMinutes: EMAIL_OTP_EXPIRES_MINUTES,
  });

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        text,
        html,
      }),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("Resend email delivery failed:", res.status, detail.slice(0, 300));
      return {
        ok: false,
        mode: "resend",
        error: "Could not deliver verification email. Please try again shortly.",
      };
    }

    return { ok: true, mode: "resend" };
  } catch (err) {
    console.error("Resend email request error:", err instanceof Error ? err.message : "unknown");
    return {
      ok: false,
      mode: "resend",
      error: "Email delivery service is temporarily unreachable.",
    };
  }
}
