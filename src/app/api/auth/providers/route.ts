import { NextResponse } from "next/server";
import { getActiveAadhaarProvider } from "@/lib/aadhaarProvider";

export async function GET() {
  return NextResponse.json({
    aadhaarProvider: getActiveAadhaarProvider(),
  });
}
