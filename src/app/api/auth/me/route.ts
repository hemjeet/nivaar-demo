import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, authUserSelect } from "@/lib/auth";
import { getInitials } from "@/lib/constants";
import { prisma } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}

const patchSchema = z.object({
  city: z.string().trim().min(2).max(60).optional(),
  name: z.string().trim().min(2).max(60).optional(),
});

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid profile data" }, { status: 400 });
  }
  const updateData = {
    ...parsed.data,
    ...(parsed.data.name ? { avatarInitials: getInitials(parsed.data.name) } : {}),
  };
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: updateData,
    select: authUserSelect,
  });
  return NextResponse.json({ user: updated });
}
