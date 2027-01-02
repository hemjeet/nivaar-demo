import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { sendMessageSchema } from "@/lib/validators";
import { detectScamKeyword, formatINR } from "@/lib/constants";
import { serializeMessage } from "@/lib/serializers";
import { checkRateLimit } from "@/lib/rateLimit";
import { loadFullMarketplaceConfig } from "@/lib/marketplaceConfig";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ threadId: string }> }
) {
  const { threadId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const thread = await prisma.chatThread.findUnique({ where: { id: threadId } });
  if (!thread) {
    return NextResponse.json({ error: "Thread not found" }, { status: 404 });
  }
  if (thread.buyerId !== user.id && thread.sellerId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const messages = await prisma.message.findMany({
    where: { threadId },
    orderBy: { createdAt: "asc" },
    include: {
      sender: { select: { id: true, username: true, avatarInitials: true } },
    },
  });

  return NextResponse.json({ messages: messages.map(serializeMessage) });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ threadId: string }> }
) {
  const { threadId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (!user.emailVerified) {
    return NextResponse.json(
      {
        error: "Verify your email address first to send messages or offers.",
        code: "EMAIL_VERIFICATION_REQUIRED",
      },
      { status: 403 }
    );
  }

  const rl = await checkRateLimit(`chat-msg:${user.id}`, 40, 300);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Sending messages too quickly. Please wait a moment." },
      { status: 429 }
    );
  }

  const thread = await prisma.chatThread.findUnique({ where: { id: threadId } });
  if (!thread) {
    return NextResponse.json({ error: "Thread not found" }, { status: 404 });
  }
  if (thread.buyerId !== user.id && thread.sellerId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = sendMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid message" },
      { status: 400 }
    );
  }

  const isOffer = parsed.data.kind === "OFFER";
  if (isOffer) {
    const listing = await prisma.listing.findUnique({
      where: { id: thread.listingId },
      select: { status: true, negotiable: true, sellerId: true, verticalId: true },
    });
    if (!listing || listing.status !== "ACTIVE") {
      return NextResponse.json(
        {
          error: `Offers are disabled because this listing is ${listing?.status.toLowerCase() || "unavailable"}.`,
        },
        { status: 409 }
      );
    }
    if (!listing.negotiable) {
      return NextResponse.json(
        { error: "This seller has marked the price as firm — offers are disabled." },
        { status: 409 }
      );
    }
    if (listing.sellerId === user.id) {
      return NextResponse.json(
        { error: "Sellers cannot send a buyer offer on their own listing." },
        { status: 400 }
      );
    }
    if (parsed.data.offerAmountInr !== undefined) {
      const cfg = await loadFullMarketplaceConfig();
      const verticalCfg = cfg.verticals.find((v) => v.id === listing.verticalId);
      const maxPrice = verticalCfg?.maxPriceInr ?? 2000000;
      if (parsed.data.offerAmountInr > maxPrice) {
        return NextResponse.json(
          {
            error: `Offer exceeds the limit for ${verticalCfg?.label || "this category"} (max ₹${maxPrice.toLocaleString("en-IN")}).`,
          },
          { status: 400 }
        );
      }
    }
  }
  const textBody = isOffer && parsed.data.offerAmountInr
    ? parsed.data.body || `Structured offer: ${formatINR(parsed.data.offerAmountInr)}`
    : parsed.data.body;
  const scamFlagged = detectScamKeyword(textBody);

  const created = await prisma.message.create({
    data: {
      threadId,
      senderId: user.id,
      body: textBody,
      kind: isOffer ? "OFFER" : "TEXT",
      offerAmountInr: isOffer ? parsed.data.offerAmountInr ?? null : null,
      offerStatus: isOffer ? "PENDING" : null,
      scamFlagged,
    },
    include: {
      sender: { select: { id: true, username: true, avatarInitials: true } },
    },
  });

  await prisma.chatThread.update({
    where: { id: threadId },
    data: { updatedAt: new Date() },
  });

  return NextResponse.json({ message: serializeMessage(created) }, { status: 201 });
}
