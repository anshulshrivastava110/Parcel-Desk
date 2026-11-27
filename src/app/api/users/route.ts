import { NextResponse, type NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireApiRole } from "@/lib/auth";
import { createUserSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(["ADMIN"]);
  if (auth.error) return auth.error;

  const parsed = createUserSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please fix the highlighted fields.", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }
  const { name, email, password, role } = parsed.data;

  if (await prisma.user.findUnique({ where: { email } })) {
    return NextResponse.json(
      { error: "This email is already in use.", fieldErrors: { email: ["Already in use"] } },
      { status: 409 },
    );
  }

  const user = await prisma.user.create({
    data: { name, email, role, passwordHash: await bcrypt.hash(password, 12) },
    select: { id: true },
  });
  return NextResponse.json(user, { status: 201 });
}
