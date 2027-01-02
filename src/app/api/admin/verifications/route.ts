import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getPrivateInvoiceSignedUrl, isCloudStorageConfigured } from "@/lib/storage";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (!user.isAdmin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const pendingUsers = await prisma.user.findMany({
    where: { idReviewStatus: "PENDING" },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      username: true,
      city: true,
      avatarInitials: true,
      idProofUrl: true,
      idProofType: true,
      aadhaarLast4: true,
      idReviewStatus: true,
      createdAt: true,
    },
  });

  const requests = await Promise.all(
    pendingUsers.map(async (u) => {
      let previewUrl: string | null = null;
      if (u.idProofUrl) {
        if (u.idProofUrl.startsWith("private://") && isCloudStorageConfigured()) {
          try {
            previewUrl = await getPrivateInvoiceSignedUrl(u.idProofUrl);
          } catch {
            previewUrl = null;
          }
        } else if (!u.idProofUrl.startsWith("private://")) {
          previewUrl = u.idProofUrl;
        }
      }
      return {
        ...u,
        previewUrl,
        createdAt: u.createdAt.toISOString(),
      };
    })
  );

  return NextResponse.json({ requests });
}
