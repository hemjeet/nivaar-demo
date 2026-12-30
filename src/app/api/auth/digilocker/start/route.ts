import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getCurrentUser } from "@/lib/auth";
import { createDigilockerSession } from "@/lib/digilockerProvider";
import { checkRateLimit } from "@/lib/rateLimit";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in first" }, { status: 401 });
  }

  const rl = await checkRateLimit(`digilocker-start:${user.id}`, 6, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const origin =
    req.headers.get("origin") ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000";
  const redirectUrl = `${origin.replace(/\/+$/, "")}/verify`;
  const verificationId = `nvr_${user.id.slice(-6)}_${randomUUID().slice(0, 8)}`;

  const session = await createDigilockerSession({
    verificationId,
    redirectUrl,
  });

  if (!session.ok || !session.url) {
    return NextResponse.json(
      { error: session.message || "Could not start DigiLocker verification" },
      { status: 502 }
    );
  }

  return NextResponse.json(session);
}
