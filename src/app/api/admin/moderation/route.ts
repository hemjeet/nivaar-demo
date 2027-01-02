import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { publicUserSelect, serializeListing } from "@/lib/serializers";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (!user.isAdmin) {
    return NextResponse.json({ error: "Admin access only" }, { status: 403 });
  }

  const rows = await prisma.listing.findMany({
    where: {
      OR: [
        { approvalStatus: { in: ["PENDING_REVIEW", "REJECTED"] } },
        { reports: { some: { status: "OPEN" } } },
      ],
    },
    orderBy: { createdAt: "desc" },
    include: {
      seller: { select: publicUserSelect },
      _count: { select: { savedBy: true, reports: true } },
      reports: {
        where: { status: "OPEN" },
        include: {
          reporter: { select: { username: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return NextResponse.json({
    queue: rows.map((r) => ({
      ...serializeListing(r, undefined, { includeModeration: true }),
      reports: r.reports.map((rep) => ({
        id: rep.id,
        listingId: rep.listingId,
        reason: rep.reason,
        details: rep.details,
        status: rep.status,
        createdAt: rep.createdAt.toISOString(),
        reporter: rep.reporter,
      })),
    })),
  });
}
