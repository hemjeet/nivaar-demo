import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

function isInternalFeedbackEnabled(): boolean {
  return (
    process.env.ENABLE_INTERNAL_FEEDBACK === "true" ||
    process.env.NEXT_PUBLIC_DEMO_MODE === "true" ||
    process.env.NODE_ENV !== "production"
  );
}

export async function GET() {
  if (!isInternalFeedbackEnabled()) {
    return NextResponse.json(
      { error: "Internal feedback endpoint is dev/demo-only." },
      { status: 404 }
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (!user.isAdmin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const items = await prisma.feedback.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const userIds = Array.from(new Set(items.map((i) => i.userId).filter(Boolean) as string[]));
  const users =
    userIds.length > 0
      ? await prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, username: true, name: true },
        })
      : [];
  const userMap = new Map(users.map((u) => [u.id, u]));

  return NextResponse.json({
    feedback: items.map((f) => ({
      id: f.id,
      category: f.category,
      message: f.message,
      contact: f.contact,
      createdAt: f.createdAt.toISOString(),
      submitter: f.userId ? userMap.get(f.userId) || null : null,
    })),
  });
}
