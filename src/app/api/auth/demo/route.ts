import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { setSessionCookie, authUserSelect } from "@/lib/auth";
import { demoLoginSchema } from "@/lib/validators";

export async function POST(req: NextRequest) {
  if (
    process.env.ENABLE_DEMO_AUTH !== "true" ||
    process.env.NEXT_PUBLIC_DEMO_MODE !== "true"
  ) {
    return NextResponse.json(
      { error: "Demo login is disabled. Please sign in with your password." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const parsed = demoLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Username required" }, { status: 400 });
  }
  const user = await prisma.user.findUnique({
    where: { username: parsed.data.username },
    select: { ...authUserSelect, tokenVersion: true },
  });
  if (!user || user.isAdmin) {
    return NextResponse.json({ error: "Demo account not found" }, { status: 404 });
  }
  await setSessionCookie({
    userId: user.id,
    username: user.username,
    tv: user.tokenVersion,
  });
  const { tokenVersion: _internalTv, ...safeUser } = user;
  void _internalTv;
  return NextResponse.json({ user: safeUser });
}
