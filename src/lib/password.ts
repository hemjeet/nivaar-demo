import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";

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

/**
 * Privacy-first salted HMAC for Aadhaar deduplication.
 * Prevents the same Aadhaar from registering multiple accounts without ever storing raw digits.
 */
export function hashAadhaar(digits12: string): string {
  const secret =
    process.env.AADHAAR_HASH_SECRET ||
    process.env.AUTH_SECRET ||
    "nivaar-ncr-aadhaar-hmac-dev-key";
  return createHmac("sha256", secret).update(digits12).digest("hex");
}
