import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authUserSelect, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  fetchDigilockerAadhaar,
  getActiveDigilockerProvider,
} from "@/lib/digilockerProvider";
import { hashAadhaar } from "@/lib/password";
import { checkRateLimit } from "@/lib/rateLimit";

const callbackSchema = z.object({
  verificationId: z.string().trim().min(4).max(100),
  demoLast4: z.string().regex(/^\d{4}$/).optional(),
});

export async function POST(req: NextRequest) {
  const mode = getActiveDigilockerProvider();
  if (mode === "disabled") {
    return NextResponse.json(
      { error: "DigiLocker identity verification is not enabled in this environment." },
      { status: 403 }
    );
  }
  if (mode === "demo" && process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
    return NextResponse.json(
      { error: "Simulated DigiLocker verification is disabled in production." },
      { status: 403 }
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in first" }, { status: 401 });
  }

  const rl = await checkRateLimit(`digilocker-cb:${user.id}`, 8, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const parsed = callbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid verification reference" }, { status: 400 });
  }

  const doc = await fetchDigilockerAadhaar({
    verificationId: parsed.data.verificationId,
    demoSeed: parsed.data.demoLast4
      ? `demo-digilocker-${parsed.data.demoLast4}`
      : `demo-user-${user.id}`,
    demoLast4: parsed.data.demoLast4 || "6172",
  });

  if (!doc.ok || !doc.identitySeed || !doc.last4) {
    return NextResponse.json(
      { error: doc.message || "DigiLocker verification failed" },
      { status: 400 }
    );
  }

  const aadhaarHash = hashAadhaar(doc.identitySeed);

  const existing = await prisma.user.findUnique({
    where: { aadhaarHash },
    select: { id: true },
  });
  if (existing && existing.id !== user.id) {
    return NextResponse.json(
      {
        error:
          "This DigiLocker Aadhaar is already linked to another Nivaar account. One identity per end-user.",
        code: "AADHAAR_ALREADY_USED",
      },
      { status: 409 }
    );
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      idVerified: true,
      aadhaarVerified: true,
      aadhaarLast4: doc.last4,
      aadhaarHash,
      aadhaarVerifiedAt: new Date(),
      ...(doc.verifiedName && user.name.startsWith("NCR User")
        ? { name: doc.verifiedName }
        : {}),
    },
    select: authUserSelect,
  });

  return NextResponse.json({ user: updated, provider: doc.mode });
}
