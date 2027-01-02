import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { passwordResetSendSchema } from "@/lib/validators";
import {
  EMAIL_OTP_EXPIRES_MINUTES,
  EMAIL_OTP_MAX_SENDS_PER_WINDOW,
  EMAIL_OTP_RESEND_COOLDOWN_SEC,
  EMAIL_OTP_WINDOW_SEC,
  canExposeSimulatedOtp,
  generateOtpCode,
  hashEmailOtp,
  normalizeEmail,
  sendEmailOtp,
} from "@/lib/emailProvider";

const GENERIC_RESET_RESPONSE = {
  ok: true,
  message: "If an account exists for that email, a 6-digit reset code has been sent.",
  cooldownSec: EMAIL_OTP_RESEND_COOLDOWN_SEC,
  expiresMinutes: EMAIL_OTP_EXPIRES_MINUTES,
};

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const parsed = passwordResetSendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Enter a valid email address." },
      { status: 400 }
    );
  }

  const email = normalizeEmail(parsed.data.email);
  const ip = getClientIp(req);

  const [emailRl, ipRl] = await Promise.all([
    checkRateLimit(`pw-reset-send:${email}`, EMAIL_OTP_MAX_SENDS_PER_WINDOW, EMAIL_OTP_WINDOW_SEC),
    checkRateLimit(`pw-reset-ip:${ip}`, 15, EMAIL_OTP_WINDOW_SEC),
  ]);

  if (!emailRl.allowed || !ipRl.allowed) {
    return NextResponse.json(
      { error: "Too many reset requests. Please wait 15 minutes and try again." },
      { status: 429 }
    );
  }

  const user = await prisma.user.findFirst({
    where: { email },
    select: { id: true, name: true },
  });

  // Always return the same generic shape so attackers cannot enumerate registered emails.
  if (!user) {
    return NextResponse.json(GENERIC_RESET_RESPONSE);
  }

  const latest = await prisma.emailOtp.findFirst({
    where: { email, userId: user.id, consumedAt: null },
    orderBy: { lastSentAt: "desc" },
    select: { lastSentAt: true },
  });

  if (latest) {
    const elapsedSec = Math.floor((Date.now() - latest.lastSentAt.getTime()) / 1000);
    if (elapsedSec < EMAIL_OTP_RESEND_COOLDOWN_SEC) {
      // Enforce cooldown silently without confirming the email exists
      return NextResponse.json(GENERIC_RESET_RESPONSE);
    }
  }

  const code = generateOtpCode();
  const codeHash = hashEmailOtp(email, code, "reset");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + EMAIL_OTP_EXPIRES_MINUTES * 60 * 1000);

  await prisma.emailOtp.updateMany({
    where: { email, userId: user.id, consumedAt: null },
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
    purpose: "reset",
  });

  if (!delivery.ok) {
    await prisma.emailOtp.delete({ where: { id: record.id } }).catch(() => {});
    return NextResponse.json(
      { error: delivery.error || "Could not send password reset email." },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ...GENERIC_RESET_RESPONSE,
    ...(canExposeSimulatedOtp() && delivery.demoCode ? { demoCode: delivery.demoCode } : {}),
  });
}
