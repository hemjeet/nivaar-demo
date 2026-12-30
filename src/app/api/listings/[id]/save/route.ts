import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to save gadgets" }, { status: 401 });
  }

  const listing = await prisma.listing.findUnique({ where: { id }, select: { id: true } });
  if (!listing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  const existing = await prisma.savedListing.findUnique({
    where: { userId_listingId: { userId: user.id, listingId: id } },
  });

  let saved = false;
  if (existing) {
    await prisma.savedListing.delete({
      where: { userId_listingId: { userId: user.id, listingId: id } },
    });
  } else {
    await prisma.savedListing.create({
      data: { userId: user.id, listingId: id },
    });
    saved = true;
  }

  const likesCount = await prisma.savedListing.count({ where: { listingId: id } });
  return NextResponse.json({ saved, likesCount });
}
