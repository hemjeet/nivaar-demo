import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, authUserSelect } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { NCR_CITIES } from "@/lib/constants";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}

const patchSchema = z.object({
  city: z.enum(NCR_CITIES).optional(),
  name: z.string().trim().min(2).max(60).optional(),
});

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid profile data" }, { status: 400 });
  }
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: parsed.data,
    select: authUserSelect,
  });
  return NextResponse.json({ user: updated });
}
