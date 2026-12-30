import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { setSessionCookie, authUserSelect } from "@/lib/auth";
import { registerSchema } from "@/lib/validators";
import { verifyMobileOtp } from "@/lib/otpProvider";
import { hashPassword } from "@/lib/password";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { getInitials } from "@/lib/constants";

export async function POST(req: NextRequest) {
  const rl = await checkRateLimit(`register:${getClientIp(req)}`, 8, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many signup attempts. Please try again in a few minutes." },
      { status: 429 }
    );
  }

  const body = await req.json();
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Please check your registration details" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const check = await verifyMobileOtp({
    phone: d.phone,
    otp: d.otp,
    sessionId: d.sessionId,
  });
  if (!check.ok) {
    return NextResponse.json(
      { error: check.message || "Invalid mobile OTP." },
      { status: 400 }
    );
  }

  const normalizedPhone = d.phone.replace(/\D/g, "").slice(-10);
  const cleanEmail = d.email ? d.email.toLowerCase() : null;

  const existing = await prisma.user.findFirst({
    where: {
      OR: [
        { username: d.username },
        { phone: normalizedPhone },
        ...(cleanEmail ? [{ email: cleanEmail }] : []),
      ],
    },
    select: { username: true, phone: true, email: true },
  });

  if (existing) {
    if (existing.username === d.username) {
      return NextResponse.json({ error: "Username is already taken" }, { status: 409 });
    }
    if (existing.phone === normalizedPhone) {
      return NextResponse.json(
        { error: "An account with this mobile number already exists. Please Log in." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "An account with this email already exists. Please Log in." },
      { status: 409 }
    );
  }

  const user = await prisma.user.create({
    data: {
      name: d.name,
      username: d.username,
      phone: normalizedPhone,
      email: cleanEmail,
      passwordHash: hashPassword(d.password),
      city: d.city,
      avatarInitials: getInitials(d.name),
      phoneVerified: true,
      idVerified: false,
      aadhaarVerified: false,
      accountType: "END_USER",
      responseRate: 100,
      dealsCount: 0,
      rating: 5.0,
      reviewsCount: 0,
    },
    select: authUserSelect,
  });

  await setSessionCookie({ userId: user.id, username: user.username });
  return NextResponse.json({ user, provider: check.mode }, { status: 201 });
}
