import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { sendMessageSchema } from "@/lib/validators";
import { detectScamKeyword, formatINR } from "@/lib/constants";
import { serializeMessage } from "@/lib/serializers";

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

  const thread = await prisma.chatThread.findUnique({ where: { id: threadId } });
  if (!thread) {
    return NextResponse.json({ error: "Thread not found" }, { status: 404 });
  }
  if (thread.buyerId !== user.id && thread.sellerId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = sendMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid message" },
      { status: 400 }
    );
  }

  const isOffer = parsed.data.kind === "OFFER";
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
