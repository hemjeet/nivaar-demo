import { NextResponse } from "next/server";
import { getActiveOtpProvider } from "@/lib/otpProvider";
import { getActiveAadhaarProvider } from "@/lib/aadhaarProvider";

export async function GET() {
  return NextResponse.json({
    otpProvider: getActiveOtpProvider(),
    aadhaarProvider: getActiveAadhaarProvider(),
  });
}
