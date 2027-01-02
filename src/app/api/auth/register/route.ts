import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import { setSessionCookie, authUserSelect } from "@/lib/auth";
import { registerSchema } from "@/lib/validators";
import { hashPassword } from "@/lib/password";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { getInitials } from "@/lib/constants";

const CURRENT_TERMS_VERSION = "2027-01";

function slugifyHandleBase(name: string, email: string): string {
  const fromName = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .slice(0, 16);
  if (fromName.length >= 3) return fromName;
  const fromEmail = (email.split("@")[0] || "member")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .slice(0, 16);
  return fromEmail.length >= 3 ? fromEmail : "member";
}

async function generateUniqueUsername(name: string, email: string): Promise<string> {
  const base = slugifyHandleBase(name, email);
  for (let i = 0; i < 6; i++) {
    const suffix = randomBytes(i < 3 ? 2 : 3).toString("hex");
    const candidate = `${base}.${suffix}`.slice(0, 24);
    const taken = await prisma.user.findUnique({
      where: { username: candidate },
      select: { id: true },
    });
    if (!taken) return candidate;
  }
  return `u.${randomBytes(5).toString("hex")}`.slice(0, 24);
}

export async function POST(req: NextRequest) {
  const rl = await checkRateLimit(`register:${getClientIp(req)}`, 10, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many signup attempts. Please try again in a few minutes." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Please check your registration details" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const cleanEmail = d.email.trim().toLowerCase();
  const normalizedPhone = d.phone
    ? d.phone.replace(/\D/g, "").slice(-10) || null
    : null;
  const requestedUsername = d.username?.trim().toLowerCase() || "";

  // Check conflicts without leaking unnecessary account details
  const existingEmail = await prisma.user.findUnique({
    where: { email: cleanEmail },
    select: { id: true },
  });
  if (existingEmail) {
    return NextResponse.json(
      { error: "An account with this email already exists. Please log in." },
      { status: 409 }
    );
  }

  if (normalizedPhone) {
    const existingPhone = await prisma.user.findUnique({
      where: { phone: normalizedPhone },
      select: { id: true },
    });
    if (existingPhone) {
      return NextResponse.json(
        { error: "An account with this mobile number already exists. Please log in." },
        { status: 409 }
      );
    }
  }

  let finalUsername = requestedUsername;
  if (finalUsername) {
    const existingUsername = await prisma.user.findUnique({
      where: { username: finalUsername },
      select: { id: true },
    });
    if (existingUsername) {
      return NextResponse.json(
        { error: "Username is already taken." },
        { status: 409 }
      );
    }
  } else {
    finalUsername = await generateUniqueUsername(d.name, cleanEmail);
  }

  const now = new Date();

  // Email-first MVP verification: users verify their email via 6-digit OTP on /verify.
  // Username is generated internally for backward compatibility; mobile number is not required.
  const user = await prisma.user.create({
    data: {
      name: d.name,
      username: finalUsername,
      phone: normalizedPhone,
      email: cleanEmail,
      passwordHash: hashPassword(d.password),
      city: d.city,
      avatarInitials: getInitials(d.name),
      emailVerified: false,
      phoneVerified: false,
      idVerified: false,
      aadhaarVerified: false,
      endUserConfirmedAt: now,
      age18ConfirmedAt: now,
      termsAcceptedAt: now,
      privacyAcceptedAt: now,
      termsVersion: CURRENT_TERMS_VERSION,
      accountType: "END_USER",
      responseRate: 100,
      dealsCount: 0,
      rating: 5.0,
      reviewsCount: 0,
    },
    select: authUserSelect,
  });

  await setSessionCookie({ userId: user.id, username: user.username, tv: 0 });
  return NextResponse.json({ user }, { status: 201 });
}
