import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hashAadhaar } from "@/lib/password";
import { sendAadhaarOkycOtp } from "@/lib/aadhaarProvider";
import { checkRateLimit } from "@/lib/rateLimit";

const sendAadhaarSchema = z.object({
  aadhaarNumber: z
    .string()
    .trim()
    .transform((s) => s.replace(/\s|-/g, ""))
    .refine((s) => /^\d{12}$/.test(s), "Enter a valid 12-digit Aadhaar number"),
  consent: z.literal(true, {
    errorMap: () => ({ message: "Consent is required before sending Aadhaar OTP" }),
  }),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first" }, { status: 401 });
  }

  const rl = await checkRateLimit(`aadhaar-send:${user.id}`, 5, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many Aadhaar OTP requests. Try again in 10 minutes." },
      { status: 429 }
    );
  }

  const body = await req.json();
  const parsed = sendAadhaarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid Aadhaar number" },
      { status: 400 }
    );
  }

  // Deduplicate BEFORE calling Cashfree so duplicate Aadhaar doesn't burn paid credits
  const aadhaarHash = hashAadhaar(parsed.data.aadhaarNumber);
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

  const result = await sendAadhaarOkycOtp(parsed.data.aadhaarNumber);
  if (!result.ok) {
    return NextResponse.json({ error: result.message }, { status: 502 });
  }

  return NextResponse.json(result);
}
