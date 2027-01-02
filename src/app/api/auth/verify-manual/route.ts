import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authUserSelect, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rateLimit";

const manualVerifySchema = z.object({
  idProofUrl: z
    .string()
    .trim()
    .min(5, "Please upload a redacted ID photo")
    .refine(
      (v) =>
        v.startsWith("private://") ||
        (process.env.NODE_ENV !== "production" && v.startsWith("/uploads/")),
      "ID proof must be uploaded through the private vault"
    ),
  idProofType: z.enum([
    "Masked Aadhaar",
    "Driving License",
    "College ID",
    "Corporate Work ID",
    "Passport (Masked)",
  ]),
  last4Hint: z
    .string()
    .trim()
    .transform((s) => s.replace(/\D/g, ""))
    .refine((s) => s === "" || s.length === 4, "Enter exactly last 4 digits (optional)")
    .optional(),
  consent: z.literal(true, {
    errorMap: () => ({ message: "Please confirm end-user consent" }),
  }),
});

export async function POST(req: NextRequest) {
  if (
    process.env.ENABLE_MANUAL_ID_REVIEW !== "true" ||
    process.env.NEXT_PUBLIC_DEMO_MODE === "true" ||
    process.env.DISABLE_REAL_ID_UPLOADS === "true"
  ) {
    return NextResponse.json(
      {
        error:
          "Manual identity document uploads are disabled during the email-first MVP.",
      },
      { status: 403 }
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in first" }, { status: 401 });
  }
  if (!user.emailVerified) {
    return NextResponse.json(
      { error: "Verify your email address first." },
      { status: 403 }
    );
  }

  const rl = await checkRateLimit(`manual-kyc:${user.id}`, 6, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const parsed = manualVerifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid verification submission" },
      { status: 400 }
    );
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      idProofUrl: parsed.data.idProofUrl,
      idProofType: parsed.data.idProofType,
      ...(parsed.data.last4Hint ? { aadhaarLast4: parsed.data.last4Hint } : {}),
      idReviewStatus: "PENDING",
      idReviewNote: null,
    },
    select: authUserSelect,
  });

  return NextResponse.json({ user: updated });
}
