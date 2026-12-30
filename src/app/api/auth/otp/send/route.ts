import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sendMobileOtp } from "@/lib/otpProvider";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

const sendSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,13}$/, "Enter a valid 10-digit Indian mobile number"),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = await checkRateLimit(`otp-send:${ip}`, 10, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many OTP requests. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const body = await req.json();
  const parsed = sendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid mobile number" },
      { status: 400 }
    );
  }

  const phoneKey = parsed.data.phone.replace(/\D/g, "").slice(-10);
  const phoneRl = await checkRateLimit(`otp-phone:${phoneKey}`, 5, 600);
  if (!phoneRl.allowed) {
    return NextResponse.json(
      { error: "OTP limit reached for this number. Try again in 10 minutes." },
      { status: 429 }
    );
  }

  const result = await sendMobileOtp(parsed.data.phone);
  if (!result.ok) {
    return NextResponse.json({ error: result.message }, { status: 502 });
  }

  return NextResponse.json(result);
}
