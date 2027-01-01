import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { authUserSelect, getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { verifyEmailOtpSchema } from "@/lib/validators";
import {
  EMAIL_OTP_MAX_ATTEMPTS,
  normalizeEmail,
  verifyEmailOtpHash,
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

  const parsed = verifyEmailOtpSchema.safeParse({
    email: rawEmail,
    code: body.code,
  });
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Enter a valid email and 6-digit code.",
      },
      { status: 400 }
    );
  }

  const email = normalizeEmail(parsed.data.email);
  const rl = await checkRateLimit(
    `email-otp-verify:${user.id}:${email}`,
    15,
    15 * 60
  );
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please try again later." },
      { status: 429 }
    );
  }

  const otpRecord = await prisma.emailOtp.findFirst({
    where: {
      email,
      userId: user.id,
      consumedAt: null,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!otpRecord) {
    return NextResponse.json(
      {
        error:
          "No active verification code found. Please request a new 6-digit code.",
      },
      { status: 400 }
    );
  }

  if (otpRecord.expiresAt.getTime() < Date.now()) {
    await prisma.emailOtp.update({
      where: { id: otpRecord.id },
      data: { consumedAt: new Date() },
    });
    return NextResponse.json(
      { error: "This code has expired. Please request a new 6-digit code." },
      { status: 410 }
    );
  }

  if (otpRecord.attempts >= EMAIL_OTP_MAX_ATTEMPTS) {
    return NextResponse.json(
      {
        error: `Maximum attempts (${EMAIL_OTP_MAX_ATTEMPTS}) reached. Please request a new code.`,
      },
      { status: 429 }
    );
  }

  const isMatch = verifyEmailOtpHash(email, parsed.data.code, otpRecord.codeHash);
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
          error: `Incorrect code. Maximum attempts (${EMAIL_OTP_MAX_ATTEMPTS}) reached — please request a new code.`,
          attemptsRemaining: 0,
        },
        { status: 429 }
      );
    }
    return NextResponse.json(
      {
        error: `Incorrect verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`,
        attemptsRemaining: remaining,
      },
      { status: 400 }
    );
  }

  // Handle race where another user claimed this email between send & verify
  if (email !== (user.email || "").toLowerCase()) {
    const conflict = await prisma.user.findFirst({
      where: { email, NOT: { id: user.id } },
      select: { id: true },
    });
    if (conflict) {
      return NextResponse.json(
        { error: "This email address is already linked to another account." },
        { status: 409 }
      );
    }
  }

  const now = new Date();
  const [, updatedUser] = await prisma.$transaction([
    prisma.emailOtp.update({
      where: { id: otpRecord.id },
      data: { consumedAt: now },
    }),
    prisma.user.update({
      where: { id: user.id },
      data: {
        email,
        emailVerified: true,
        emailVerifiedAt: now,
      },
      select: authUserSelect,
    }),
  ]);

  return NextResponse.json({ ok: true, user: updatedUser });
}
