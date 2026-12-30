import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { setSessionCookie, authUserSelect } from "@/lib/auth";
import { demoLoginSchema } from "@/lib/validators";

export async function POST(req: NextRequest) {
  if (process.env.ENABLE_DEMO_AUTH !== "true") {
    return NextResponse.json(
      { error: "Demo login is disabled. Please sign in with your password." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = demoLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Username required" }, { status: 400 });
  }
  const user = await prisma.user.findUnique({
    where: { username: parsed.data.username },
    select: authUserSelect,
  });
  if (!user) {
    return NextResponse.json({ error: "Demo account not found" }, { status: 404 });
  }
  await setSessionCookie({ userId: user.id, username: user.username });
  return NextResponse.json({ user });
}
