import { NextResponse, type NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireApiRole } from "@/lib/auth";
import { updateUserSchema } from "@/lib/validation";

/** Activate/deactivate an account or reset its password (admin only). */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN"]);
  if (auth.error) return auth.error;
  const { id } = await params;

  const parsed = updateUserSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  }
  if (id === auth.session.userId && parsed.data.active === false) {
    return NextResponse.json({ error: "You can't deactivate your own account." }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { id }, select: { id: true } });
  if (!existing) return NextResponse.json({ error: "User not found" }, { status: 404 });

  await prisma.user.update({
    where: { id },
    data: {
      ...(parsed.data.active !== undefined && { active: parsed.data.active }),
      ...(parsed.data.password && { passwordHash: await bcrypt.hash(parsed.data.password, 12) }),
    },
  });
  return NextResponse.json({ ok: true });
}
