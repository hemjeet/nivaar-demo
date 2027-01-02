import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getCurrentUser } from "@/lib/auth";
import {
  createDigilockerSession,
  getActiveDigilockerProvider,
} from "@/lib/digilockerProvider";
import { checkRateLimit } from "@/lib/rateLimit";

function getSafeAppOrigin(req: NextRequest): string {
  const configured = (process.env.NEXT_PUBLIC_APP_URL || "").trim().replace(/\/+$/, "");
  if (configured.startsWith("https://") || configured.startsWith("http://")) {
    return configured;
  }
  const prodHost = (process.env.VERCEL_PROJECT_PRODUCTION_URL || "").trim().replace(/\/+$/, "");
  if (prodHost) return `https://${prodHost}`;
  if (process.env.NODE_ENV !== "production") {
    const reqOrigin = req.nextUrl.origin;
    if (reqOrigin.startsWith("http://localhost") || reqOrigin.startsWith("http://127.0.0.1")) {
      return reqOrigin;
    }
  }
  return "https://www.nivaarmarketplace.in";
}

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

  const rl = await checkRateLimit(`digilocker-start:${user.id}`, 6, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const redirectUrl = `${getSafeAppOrigin(req)}/verify`;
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
