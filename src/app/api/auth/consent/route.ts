import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { authUserSelect, getCurrentUser } from "@/lib/auth";
import { CURRENT_TERMS_VERSION } from "@/lib/constants";
import { checkRateLimit } from "@/lib/rateLimit";

const consentSchema = z.object({
  endUserOnly: z.literal(true, {
    errorMap: () => ({
      message: "Confirm you are an individual end-user, not a dealer or broker.",
    }),
  }),
  ageConfirmed: z.literal(true, {
    errorMap: () => ({
      message: "Confirm you are 18 years or older.",
    }),
  }),
  termsAccepted: z.literal(true, {
    errorMap: () => ({
      message: "Please accept the updated Terms of Service.",
    }),
  }),
  privacyAccepted: z.literal(true, {
    errorMap: () => ({
      message: "Please accept the updated Privacy Policy.",
    }),
  }),
});

/**
 * Records explicit user acceptance of the current multi-vertical Terms, Privacy Policy,
 * 18+ age eligibility, and individual end-user declaration. Never silently backfilled.
 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const rl = await checkRateLimit(`consent:${user.id}`, 10, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const parsed = consentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Please confirm all required declarations." },
      { status: 400 }
    );
  }

  const now = new Date();
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      endUserConfirmedAt: now,
      age18ConfirmedAt: now,
      termsAcceptedAt: now,
      privacyAcceptedAt: now,
      termsVersion: CURRENT_TERMS_VERSION,
    },
    select: authUserSelect,
  });

  return NextResponse.json({ ok: true, user: updated });
}
