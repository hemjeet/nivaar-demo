import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, authUserSelect } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { aadhaarVerifySchema } from "@/lib/validators";
import { verifyAadhaarOkycOtp } from "@/lib/aadhaarProvider";
import { hashAadhaar } from "@/lib/password";
import { checkRateLimit } from "@/lib/rateLimit";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first" }, { status: 401 });
  }

  const rl = await checkRateLimit(`aadhaar:${user.id}`, 5, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Try again shortly." },
      { status: 429 }
    );
  }

  const body = await req.json();
  const parsed = aadhaarVerifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid Aadhaar verification input" },
      { status: 400 }
    );
  }

  const last4 = parsed.data.aadhaarNumber.slice(-4);
  const aadhaarHash = hashAadhaar(parsed.data.aadhaarNumber);

  // Check uniqueness before updating
  const existing = await prisma.user.findUnique({
    where: { aadhaarHash },
    select: { id: true },
  });
  if (existing && existing.id !== user.id) {
    return NextResponse.json(
      {
        error:
          "This Aadhaar is already linked to another Nivaar NCR account. One identity per end-user.",
        code: "AADHAAR_ALREADY_USED",
      },
      { status: 409 }
    );
  }

  const check = await verifyAadhaarOkycOtp({
    refId: parsed.data.refId,
    otp: parsed.data.otp,
  });
  if (!check.ok) {
    return NextResponse.json(
      { error: check.message || "Invalid or expired Aadhaar OTP." },
      { status: 400 }
    );
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      phoneVerified: true, // Verified via UIDAI OTP sent to Aadhaar-linked mobile
      aadhaarVerified: true,
      idVerified: true,
      aadhaarLast4: last4,
      aadhaarHash,
      aadhaarVerifiedAt: new Date(),
      ...(check.verifiedName && !user.name ? { name: check.verifiedName } : {}),
    },
    select: authUserSelect,
  });

  return NextResponse.json({ user: updated, provider: check.mode });
}
