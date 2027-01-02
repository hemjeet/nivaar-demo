import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";

const DEV_FALLBACK_AADHAAR_SECRET = "nivaar-ncr-aadhaar-hmac-dev-key";

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

function getAadhaarHashSecret(): string {
  const configured = (
    process.env.AADHAAR_HASH_SECRET ||
    process.env.AUTH_SECRET ||
    ""
  ).trim();
  if (configured.length >= 32) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AADHAAR_HASH_SECRET (or AUTH_SECRET) must be configured in production (min 32 chars)."
    );
  }
  return configured || DEV_FALLBACK_AADHAAR_SECRET;
}

/**
 * Privacy-first salted HMAC for Aadhaar deduplication.
 * Prevents the same Aadhaar from registering multiple accounts without ever storing raw digits.
 */
export function hashAadhaar(digits12: string): string {
  return createHmac("sha256", getAadhaarHashSecret())
    .update(digits12)
    .digest("hex");
}
