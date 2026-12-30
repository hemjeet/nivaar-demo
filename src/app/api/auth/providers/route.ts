import { NextResponse } from "next/server";
import { getActiveOtpProvider } from "@/lib/otpProvider";
import { getActiveAadhaarProvider } from "@/lib/aadhaarProvider";
import { isFirebaseServerConfigured } from "@/lib/firebaseVerify";

export async function GET() {
  const firebaseEnabled = Boolean(
    isFirebaseServerConfigured() &&
      process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
  );
  const otpProvider = firebaseEnabled ? "firebase" : getActiveOtpProvider();

  return NextResponse.json({
    otpProvider,
    firebaseEnabled,
    aadhaarProvider: getActiveAadhaarProvider(),
  });
}
