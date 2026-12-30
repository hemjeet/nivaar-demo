import { NextResponse } from "next/server";
import { getActiveDigilockerProvider } from "@/lib/digilockerProvider";

export async function GET() {
  return NextResponse.json({
    digilockerProvider: getActiveDigilockerProvider(),
  });
}
