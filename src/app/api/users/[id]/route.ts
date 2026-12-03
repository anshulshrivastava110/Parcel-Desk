import { NextResponse, type NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireApiRole } from "@/lib/auth";
import { updateUserSchema } from "@/lib/validation";

/** Edit an account (name, email, role), activate/deactivate it, or reset its password (admin only). */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN"]);
  if (auth.error) return auth.error;
  const { id } = await params;

  const parsed = updateUserSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }
  const { active, password, name, email, role } = parsed.data;
  if (id === auth.session.userId && active === false) {
    return NextResponse.json({ error: "You can't deactivate your own account." }, { status: 400 });
  }
  // Stops an admin from locking themselves out of the dashboard.
  if (id === auth.session.userId && role && role !== "ADMIN") {
    return NextResponse.json({ error: "You can't remove your own admin access." }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { id }, select: { id: true } });
  if (!existing) return NextResponse.json({ error: "User not found" }, { status: 404 });

  if (email) {
    const taken = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (taken && taken.id !== id) {
      return NextResponse.json(
        { error: "This email is already in use.", fieldErrors: { email: ["Already in use"] } },
        { status: 409 },
      );
    }
  }

  await prisma.user.update({
    where: { id },
    data: {
      ...(active !== undefined && { active }),
      ...(password && { passwordHash: await bcrypt.hash(password, 12) }),
      ...(name && { name }),
      ...(email && { email }),
      ...(role && { role }),
    },
  });
  return NextResponse.json({ ok: true });
}
