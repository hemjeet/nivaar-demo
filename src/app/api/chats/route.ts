import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { safeParsePhotos } from "@/lib/constants";
import { serializeMessage } from "@/lib/serializers";
import { checkRateLimit } from "@/lib/rateLimit";
import { isStageVisible, loadFullMarketplaceConfig } from "@/lib/marketplaceConfig";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const threads = await prisma.chatThread.findMany({
    where: { OR: [{ buyerId: user.id }, { sellerId: user.id }] },
    orderBy: { updatedAt: "desc" },
    include: {
      listing: {
        select: {
          id: true,
          title: true,
          priceInr: true,
          city: true,
          meetupZone: true,
          photosJson: true,
          status: true,
          negotiable: true,
        },
      },
      buyer: {
        select: {
          id: true,
          name: true,
          username: true,
          avatarInitials: true,
          emailVerified: true,
          idVerified: true,
          aadhaarVerified: true,
          responseRate: true,
        },
      },
      seller: {
        select: {
          id: true,
          name: true,
          username: true,
          avatarInitials: true,
          emailVerified: true,
          idVerified: true,
          aadhaarVerified: true,
          responseRate: true,
        },
      },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          sender: { select: { id: true, username: true, avatarInitials: true } },
        },
      },
    },
  });

  return NextResponse.json({
    threads: threads.map((t) => ({
      id: t.id,
      listingId: t.listingId,
      buyerId: t.buyerId,
      sellerId: t.sellerId,
      updatedAt: t.updatedAt.toISOString(),
      listing: {
        id: t.listing.id,
        title: t.listing.title,
        priceInr: t.listing.priceInr,
        city: t.listing.city,
        meetupZone: t.listing.meetupZone,
        photos: safeParsePhotos(t.listing.photosJson),
        status: t.listing.status,
        negotiable: t.listing.negotiable,
      },
      otherUser: t.buyerId === user.id ? t.seller : t.buyer,
      lastMessage: t.messages[0] ? serializeMessage(t.messages[0]) : null,
    })),
  });
}

const createThreadSchema = z.object({
  listingId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to chat with the seller" }, { status: 401 });
  }
  if (!user.emailVerified) {
    return NextResponse.json(
      {
        error: "Verify your email address first to message sellers & keep chats spam-free.",
        code: "EMAIL_VERIFICATION_REQUIRED",
      },
      { status: 403 }
    );
  }

  const rl = await checkRateLimit(`chat-open:${user.id}`, 20, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many new chats started. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const parsed = createThreadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Listing ID is required" }, { status: 400 });
  }

  const listing = await prisma.listing.findUnique({ where: { id: parsed.data.listingId } });
  if (!listing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  if (listing.sellerId === user.id) {
    return NextResponse.json({ error: "You cannot start a buyer chat on your own listing" }, { status: 400 });
  }
  if (!user.isAdmin) {
    if (listing.approvalStatus !== "APPROVED") {
      return NextResponse.json({ error: "Listing is not available for messaging" }, { status: 404 });
    }
    const cfg = await loadFullMarketplaceConfig();
    const v = cfg.verticals.find((x) => x.id === listing.verticalId);
    const c = cfg.categories.find((x) => x.id === listing.category);
    if (
      !v ||
      !c ||
      !isStageVisible(v.id, v.isEnabled, v.rolloutStage, false) ||
      !isStageVisible(c.id, c.isEnabled, c.rolloutStage, false)
    ) {
      return NextResponse.json({ error: "Listing is not available for messaging" }, { status: 404 });
    }
  }

  const thread = await prisma.chatThread.upsert({
    where: {
      listingId_buyerId: {
        listingId: listing.id,
        buyerId: user.id,
      },
    },
    update: {},
    create: {
      listingId: listing.id,
      buyerId: user.id,
      sellerId: listing.sellerId,
    },
  });

  return NextResponse.json({ threadId: thread.id });
}
