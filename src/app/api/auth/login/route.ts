import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { setSessionCookie, authUserSelect } from "@/lib/auth";
import { passwordLoginSchema } from "@/lib/validators";
import { verifyPassword } from "@/lib/password";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const ipRl = await checkRateLimit(`login:${ip}`, 15, 300);
  if (!ipRl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const parsed = passwordLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Enter your credentials" },
      { status: 400 }
    );
  }

  const raw = parsed.data.identifier.toLowerCase();
  const idRl = await checkRateLimit(`login-id:${raw}`, 10, 300);
  if (!idRl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts for this account. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const isPhoneLike = /^\+?[0-9]{10,13}$/.test(raw.replace(/[\s-]/g, ""));
  const phoneCandidate = isPhoneLike
    ? raw.replace(/\D/g, "").slice(-10)
    : "";

  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { username: raw },
        { email: raw },
        ...(phoneCandidate.length === 10 ? [{ phone: phoneCandidate }] : []),
      ],
    },
    select: {
      id: true,
      username: true,
      passwordHash: true,
      tokenVersion: true,
    },
  });

  if (!user || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return NextResponse.json(
      { error: "Invalid credentials. Double-check your details or click Forgot password? to reset." },
      { status: 401 }
    );
  }

  await setSessionCookie({
    userId: user.id,
    username: user.username,
    tv: user.tokenVersion,
  });

  const safeUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: authUserSelect,
  });
  return NextResponse.json({ user: safeUser });
}
