import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { authUserSelect, setSessionCookie } from "@/lib/auth";
import { verifyFirebaseIdToken } from "@/lib/firebaseVerify";
import { hashPassword } from "@/lib/password";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { NCR_CITIES, getInitials } from "@/lib/constants";

const firebaseAuthSchema = z.object({
  idToken: z.string().min(20, "Missing Firebase ID token"),
  mode: z.enum(["login", "register"]).default("login"),
  name: z.string().trim().min(2).max(60).optional(),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._]{3,24}$/, "Username: 3–24 chars (letters, numbers, . or _)")
    .optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  password: z.string().min(6).max(72).optional(),
  city: z.enum(NCR_CITIES).optional(),
  endUserOnly: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const rl = await checkRateLimit(`firebase-auth:${getClientIp(req)}`, 15, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many auth attempts. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const body = await req.json();
  const parsed = firebaseAuthSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid request" },
      { status: 400 }
    );
  }

  let verified;
  try {
    verified = await verifyFirebaseIdToken(parsed.data.idToken);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Phone verification failed: ${err.message}`
            : "Invalid Firebase token",
      },
      { status: 401 }
    );
  }

  const normalizedPhone = verified.phoneNumber.replace(/\D/g, "").slice(-10);
  const d = parsed.data;

  let user = await prisma.user.findUnique({
    where: { phone: normalizedPhone },
    select: authUserSelect,
  });

  if (d.mode === "register") {
    if (!d.endUserOnly) {
      return NextResponse.json(
        { error: "Confirm you are an individual end-user, not a dealer." },
        { status: 400 }
      );
    }
    if (user) {
      // Already registered — sign them in cleanly
      await setSessionCookie({ userId: user.id, username: user.username });
      return NextResponse.json({ user, provider: "firebase", existing: true });
    }

    const cleanName = d.name || `NCR User ${normalizedPhone.slice(-4)}`;
    const cleanUsername =
      d.username ||
      `${cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ".")
        .replace(/^\.+|\.+$/g, "")
        .slice(0, 16) || "user"}.${normalizedPhone.slice(-4)}`;
    const cleanEmail = d.email ? d.email.toLowerCase() : null;

    const dup = await prisma.user.findFirst({
      where: {
        OR: [
          { username: cleanUsername },
          ...(cleanEmail ? [{ email: cleanEmail }] : []),
        ],
      },
      select: { username: true },
    });
    if (dup) {
      return NextResponse.json(
        {
          error:
            dup.username === cleanUsername
              ? "Username is already taken"
              : "Email is already registered",
        },
        { status: 409 }
      );
    }

    user = await prisma.user.create({
      data: {
        name: cleanName,
        username: cleanUsername,
        phone: normalizedPhone,
        email: cleanEmail,
        passwordHash: d.password ? hashPassword(d.password) : null,
        city: d.city || "Delhi",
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
  } else if (!user) {
    const cleanName = `NCR User ${normalizedPhone.slice(-4)}`;
    user = await prisma.user.create({
      data: {
        name: cleanName,
        username: `user.${normalizedPhone.slice(-4)}.${Date.now().toString().slice(-3)}`,
        phone: normalizedPhone,
        city: "Delhi",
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
  return NextResponse.json({ user, provider: "firebase" });
}
