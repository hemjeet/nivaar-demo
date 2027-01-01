import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { passwordResetConfirmSchema } from "@/lib/validators";
import { hashPassword } from "@/lib/password";
import {
  EMAIL_OTP_MAX_ATTEMPTS,
  normalizeEmail,
  verifyEmailOtpHash,
} from "@/lib/emailProvider";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const parsed = passwordResetConfirmSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Please check your reset details." },
      { status: 400 }
    );
  }

  const email = normalizeEmail(parsed.data.email);
  const ip = getClientIp(req);
  const [emailRl, ipRl] = await Promise.all([
    checkRateLimit(`pw-reset-confirm:${email}`, 15, 15 * 60),
    checkRateLimit(`pw-reset-confirm-ip:${ip}`, 25, 15 * 60),
  ]);

  if (!emailRl.allowed || !ipRl.allowed) {
    return NextResponse.json(
      { error: "Too many reset attempts. Please try again later." },
      { status: 429 }
    );
  }

  const user = await prisma.user.findFirst({
    where: { email },
    select: { id: true, emailVerified: true },
  });

  if (!user) {
    return NextResponse.json(
      { error: "Invalid or expired reset code. Please request a new one." },
      { status: 400 }
    );
  }

  const otpRecord = await prisma.emailOtp.findFirst({
    where: { email, userId: user.id, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });

  if (!otpRecord) {
    return NextResponse.json(
      { error: "No active reset code found. Please request a new 6-digit code." },
      { status: 400 }
    );
  }

  if (otpRecord.expiresAt.getTime() < Date.now()) {
    await prisma.emailOtp.update({
      where: { id: otpRecord.id },
      data: { consumedAt: new Date() },
    });
    return NextResponse.json(
      { error: "This reset code has expired. Please request a new one." },
      { status: 410 }
    );
  }

  if (otpRecord.attempts >= EMAIL_OTP_MAX_ATTEMPTS) {
    return NextResponse.json(
      {
        error: `Maximum attempts (${EMAIL_OTP_MAX_ATTEMPTS}) reached. Please request a new reset code.`,
      },
      { status: 429 }
    );
  }

  // Strictly verify with purpose: "reset" so email-verify codes can never reset passwords
  const isMatch = verifyEmailOtpHash(email, parsed.data.code, otpRecord.codeHash, "reset");
  if (!isMatch) {
    const nextAttempts = otpRecord.attempts + 1;
    await prisma.emailOtp.update({
      where: { id: otpRecord.id },
      data: { attempts: nextAttempts },
    });
    const remaining = Math.max(0, EMAIL_OTP_MAX_ATTEMPTS - nextAttempts);
    if (remaining === 0) {
      return NextResponse.json(
        {
          error: `Incorrect code. Maximum attempts (${EMAIL_OTP_MAX_ATTEMPTS}) reached — request a new code.`,
          attemptsRemaining: 0,
        },
        { status: 429 }
      );
    }
    return NextResponse.json(
      {
        error: `Incorrect reset code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`,
        attemptsRemaining: remaining,
      },
      { status: 400 }
    );
  }

  const now = new Date();
  await prisma.$transaction([
    prisma.emailOtp.update({
      where: { id: otpRecord.id },
      data: { consumedAt: now },
    }),
    prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: hashPassword(parsed.data.newPassword),
        ...(user.emailVerified ? {} : { emailVerified: true, emailVerifiedAt: now }),
      },
    }),
  ]);

  return NextResponse.json({
    ok: true,
    message: "Password updated! You can now log in with your new password.",
  });
}
