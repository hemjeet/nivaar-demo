import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { updateOfferSchema } from "@/lib/validators";
import { formatINR } from "@/lib/constants";
import { serializeMessage } from "@/lib/serializers";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ messageId: string }> }
) {
  const { messageId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const msg = await prisma.message.findUnique({
    where: { id: messageId },
    include: { thread: true },
  });

  if (!msg || msg.kind !== "OFFER") {
    return NextResponse.json({ error: "Offer not found" }, { status: 404 });
  }

  if (msg.thread.sellerId !== user.id && msg.thread.buyerId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (msg.senderId === user.id) {
    return NextResponse.json(
      { error: "Only the recipient of an offer can accept or decline it." },
      { status: 403 }
    );
  }
  if (msg.offerStatus !== "PENDING") {
    return NextResponse.json(
      { error: "This offer has already been responded to." },
      { status: 409 }
    );
  }

  const body = await req.json();
  const parsed = updateOfferSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const updated = await prisma.message.update({
    where: { id: messageId },
    data: { offerStatus: parsed.data.status },
    include: {
      sender: { select: { id: true, username: true, avatarInitials: true } },
    },
  });

  await prisma.message.create({
    data: {
      threadId: msg.threadId,
      senderId: user.id,
      kind: "SYSTEM",
      body:
        parsed.data.status === "ACCEPTED"
          ? `Offer of ${formatINR(msg.offerAmountInr ?? 0)} accepted. Please inspect in person at the agreed public Metro/Mall zone.`
          : `Offer of ${formatINR(msg.offerAmountInr ?? 0)} was declined.`,
    },
  });

  await prisma.chatThread.update({
    where: { id: msg.threadId },
    data: { updatedAt: new Date() },
  });

  return NextResponse.json({ message: serializeMessage(updated) });
}
