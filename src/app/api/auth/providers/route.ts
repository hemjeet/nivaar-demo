import { NextResponse } from "next/server";
import { getActiveDigilockerProvider } from "@/lib/digilockerProvider";
import { getEmailProviderMode } from "@/lib/emailProvider";
import { getVerificationTiers } from "@/lib/verificationProviders";

export async function GET() {
  return NextResponse.json({
    emailProvider: getEmailProviderMode(),
    digilockerProvider: getActiveDigilockerProvider(),
    tiers: getVerificationTiers(),
  });
}
