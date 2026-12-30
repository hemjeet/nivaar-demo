import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { setSessionCookie, authUserSelect } from "@/lib/auth";
import { otpLoginSchema } from "@/lib/validators";
import { verifyMobileOtp } from "@/lib/otpProvider";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { getInitials } from "@/lib/constants";

export async function POST(req: NextRequest) {
  const rl = await checkRateLimit(`otp-verify:${getClientIp(req)}`, 15, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many OTP attempts. Please try again later." },
      { status: 429 }
    );
  }

  const body = await req.json();
  const parsed = otpLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 }
    );
  }

  const check = await verifyMobileOtp({
    phone: parsed.data.phone,
    otp: parsed.data.otp,
    sessionId: parsed.data.sessionId,
  });
  if (!check.ok) {
    return NextResponse.json(
      { error: check.message || "Invalid or expired OTP." },
      { status: 400 }
    );
  }

  const normalizedPhone = parsed.data.phone.replace(/\D/g, "").slice(-10);
  let user = await prisma.user.findUnique({
    where: { phone: normalizedPhone },
    select: authUserSelect,
  });

  if (!user) {
    const cleanName = parsed.data.name || `NCR User ${normalizedPhone.slice(-4)}`;
    const baseUser = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ".")
      .replace(/^\.+|\.+$/g, "")
      .slice(0, 18);
    const uniqueUsername = `${baseUser || "user"}.${normalizedPhone.slice(-4)}`;

    user = await prisma.user.create({
      data: {
        name: cleanName,
        username: uniqueUsername,
        phone: normalizedPhone,
        city: parsed.data.city || "Delhi",
        avatarInitials: getInitials(cleanName),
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
  }

  await setSessionCookie({ userId: user.id, username: user.username });
  return NextResponse.json({ user, provider: check.mode });
}
