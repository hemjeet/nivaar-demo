import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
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

  const session = await getSession();

  try {
    const saved = await prisma.feedback.create({
      data: {
        category: parsed.data.category,
        message: parsed.data.message,
        contact: parsed.data.contact,
        userId: session?.userId ?? null,
      },
      select: { id: true, createdAt: true },
    });

    return NextResponse.json(
      {
        ok: true,
        id: saved.id,
        note: "Thank you! Your feedback has been saved for the Nivaar team.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Feedback save failed:", err);
    return NextResponse.json(
      { error: "Could not save feedback right now. Please try again." },
      { status: 500 }
    );
  }
}
