import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { sendEmailOtpSchema } from "@/lib/validators";
import {
  EMAIL_OTP_EXPIRES_MINUTES,
  EMAIL_OTP_MAX_SENDS_PER_WINDOW,
  EMAIL_OTP_RESEND_COOLDOWN_SEC,
  EMAIL_OTP_WINDOW_SEC,
  generateOtpCode,
  hashEmailOtp,
  normalizeEmail,
  sendEmailOtp,
} from "@/lib/emailProvider";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please log in to verify your email address." },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const rawEmail =
    typeof body.email === "string" && body.email.trim()
      ? body.email
      : user.email || "";

  const parsed = sendEmailOtpSchema.safeParse({ email: rawEmail });
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Please enter a valid email address.",
      },
      { status: 400 }
    );
  }

  const email = normalizeEmail(parsed.data.email);

  // Prevent taking over another user's email address
  if (email !== (user.email || "").toLowerCase()) {
    const conflict = await prisma.user.findFirst({
      where: {
        email,
        NOT: { id: user.id },
      },
      select: { id: true },
    });
    if (conflict) {
      return NextResponse.json(
        { error: "This email address is already linked to another account." },
        { status: 409 }
      );
    }
  }

  // Rate limit per user+email and per IP
  const ip = getClientIp(req);
  const [userRl, ipRl] = await Promise.all([
    checkRateLimit(
      `email-otp-send:${user.id}:${email}`,
      EMAIL_OTP_MAX_SENDS_PER_WINDOW,
      EMAIL_OTP_WINDOW_SEC
    ),
    checkRateLimit(`email-otp-ip:${ip}`, 15, EMAIL_OTP_WINDOW_SEC),
  ]);

  if (!userRl.allowed || !ipRl.allowed) {
    return NextResponse.json(
      {
        error:
          "Too many verification code requests. Please wait 15 minutes and try again.",
      },
      { status: 429 }
    );
  }

  // DB-backed resend cooldown check (survives serverless cold starts)
  const latest = await prisma.emailOtp.findFirst({
    where: { email, consumedAt: null },
    orderBy: { lastSentAt: "desc" },
    select: { lastSentAt: true },
  });

  if (latest) {
    const elapsedSec = Math.floor(
      (Date.now() - latest.lastSentAt.getTime()) / 1000
    );
    if (elapsedSec < EMAIL_OTP_RESEND_COOLDOWN_SEC) {
      const retryAfterSec = EMAIL_OTP_RESEND_COOLDOWN_SEC - elapsedSec;
      return NextResponse.json(
        {
          error: `Please wait ${retryAfterSec}s before requesting another code.`,
          retryAfterSec,
        },
        { status: 429 }
      );
    }
  }

  const code = generateOtpCode();
  const codeHash = hashEmailOtp(email, code);
  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + EMAIL_OTP_EXPIRES_MINUTES * 60 * 1000
  );

  // Invalidate any prior unconsumed OTPs for this email before creating a fresh one
  await prisma.emailOtp.updateMany({
    where: { email, consumedAt: null },
    data: { consumedAt: now },
  });

  const record = await prisma.emailOtp.create({
    data: {
      email,
      userId: user.id,
      codeHash,
      expiresAt,
      attempts: 0,
      lastSentAt: now,
    },
    select: { id: true },
  });

  const delivery = await sendEmailOtp({
    to: email,
    code,
    recipientName: user.name,
  });

  if (!delivery.ok) {
    // Clean up failed OTP record so user isn't stuck on cooldown
    await prisma.emailOtp.delete({ where: { id: record.id } }).catch(() => {});
    return NextResponse.json(
      { error: delivery.error || "Could not send verification email." },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    email,
    mode: delivery.mode,
    cooldownSec: EMAIL_OTP_RESEND_COOLDOWN_SEC,
    expiresMinutes: EMAIL_OTP_EXPIRES_MINUTES,
    ...(delivery.demoCode ? { demoCode: delivery.demoCode } : {}),
  });
}
