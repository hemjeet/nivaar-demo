import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./db";

const SESSION_COOKIE = "nivaar_session";
const DEV_FALLBACK_AUTH_SECRET =
  "nivaar-ncr-local-dev-secret-change-in-production-32chars";

export function isDemoMode(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "true";
}

function getSecret() {
  const configured = (process.env.AUTH_SECRET || "").trim();
  if (configured.length >= 32) {
    return new TextEncoder().encode(configured);
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET must be set to a random value of at least 32 characters in production."
    );
  }
  return new TextEncoder().encode(configured || DEV_FALLBACK_AUTH_SECRET);
}

function shouldUseSecureCookies(): boolean {
  return (
    process.env.NODE_ENV === "production" ||
    process.env.FORCE_SECURE_COOKIES === "true"
  );
}

export interface SessionPayload {
  userId: string;
  username: string;
  tv?: number; // User.tokenVersion for instant session revocation on password reset
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    username: payload.username,
    tv: typeof payload.tv === "number" ? payload.tv : 0,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(getSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      algorithms: ["HS256"],
    });
    if (typeof payload.userId === "string" && typeof payload.username === "string") {
      return {
        userId: payload.userId,
        username: payload.username,
        ...(typeof payload.tv === "number" ? { tv: payload.tv } : {}),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function setSessionCookie(payload: SessionPayload) {
  const token = await createSessionToken(payload);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: shouldUseSecureCookies(),
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: shouldUseSecureCookies(),
    maxAge: 0,
  });
}

export const authUserSelect = {
  id: true,
  name: true,
  username: true,
  phone: true,
  email: true,
  city: true,
  avatarInitials: true,
  phoneVerified: true,
  emailVerified: true,
  emailVerifiedAt: true,
  endUserConfirmedAt: true,
  age18ConfirmedAt: true,
  termsAcceptedAt: true,
  privacyAcceptedAt: true,
  termsVersion: true,
  idVerified: true,
  aadhaarVerified: true,
  aadhaarVerifiedAt: true,
  idReviewStatus: true,
  idReviewNote: true,
  idProofType: true,
  isAdmin: true,
  accountType: true,
  responseRate: true,
  dealsCount: true,
  rating: true,
  reviewsCount: true,
  createdAt: true,
} as const;

/**
 * Fast, zero-DB JWT session check for Server Components & read routes
 * that only need `userId` / `username` without fetching the full User row.
 * Note: For state-changing or privileged actions, always use `getCurrentUser()`
 * so `tokenVersion` revocation is verified against Postgres.
 */
export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  const row = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      ...authUserSelect,
      tokenVersion: true,
    },
  });
  if (!row) return null;

  // Backward-compatible tokenVersion validation:
  // - Tokens without `tv` (pre-migration) stay valid only while tokenVersion === 0.
  // - Password reset increments tokenVersion, immediately revoking all prior JWTs.
  const tokenTv = typeof session.tv === "number" ? session.tv : 0;
  if (row.tokenVersion !== tokenTv) {
    return null;
  }

  const { tokenVersion: _internalTv, ...safeUser } = row;
  void _internalTv;
  return safeUser;
}
