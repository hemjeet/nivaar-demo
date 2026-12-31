import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

const feedbackSchema = z.object({
  category: z.enum(["bug", "ux", "feature", "other"]).default("ux"),
  message: z
    .string()
    .trim()
    .min(10, "Please share at least 10 characters of feedback.")
    .max(1000),
  contact: z.string().trim().max(120).optional().default(""),
});

export async function POST(req: NextRequest) {
  const rl = await checkRateLimit(`feedback:${getClientIp(req)}`, 8, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many feedback submissions. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid feedback submission." },
      { status: 400 }
    );
  }

  // Recorded in server logs for demo review (no DB table change required)
  console.info("[DEMO_FEEDBACK]", JSON.stringify({
    category: parsed.data.category,
    message: parsed.data.message,
    hasContact: Boolean(parsed.data.contact),
    at: new Date().toISOString(),
  }));

  return NextResponse.json({
    ok: true,
    note: "Thank you! Your feedback has been recorded for the Nivaar team.",
  });
}
