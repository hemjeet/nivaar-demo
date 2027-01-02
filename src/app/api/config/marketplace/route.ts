import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getMarketplaceConfigForViewer } from "@/lib/marketplaceConfig";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    const isAdmin = Boolean(user?.isAdmin);
    const config = await getMarketplaceConfigForViewer(isAdmin);
    return NextResponse.json(
      { ...config, isAdminView: isAdmin },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("Marketplace config fetch error:", err instanceof Error ? err.name : "unknown");
    return NextResponse.json(
      { error: "Could not load marketplace configuration." },
      { status: 500 }
    );
  }
}
