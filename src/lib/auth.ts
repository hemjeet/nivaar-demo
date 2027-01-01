import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./db";

const SESSION_COOKIE = "nivaar_session";

function getSecret() {
  const secret =
    process.env.AUTH_SECRET || "nivaar-ncr-local-dev-secret-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  username: string;
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(getSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (typeof payload.userId === "string" && typeof payload.username === "string") {
      return { userId: payload.userId, username: payload.username };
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
    secure: process.env.FORCE_SECURE_COOKIES === "true",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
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
  return prisma.user.findUnique({
    where: { id: session.userId },
    select: authUserSelect,
  });
}
