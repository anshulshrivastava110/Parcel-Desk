import { NextResponse, type NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireApiRole } from "@/lib/auth";
import { changeOwnPasswordSchema } from "@/lib/validation";
import { clearFailures, isLocked, recordFailure } from "@/lib/rate-limit";

/** Any signed-in user changes their own password. Requires the current one. */
export async function POST(req: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "LOGISTICS"]);
  if (auth.error) return auth.error;

  const parsed = changeOwnPasswordSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }
  const { currentPassword, newPassword } = parsed.data;

  // Same lockout as login, so this can't be used to guess the current password.
  const key = `pw-change:${auth.session.userId}`;
  if (isLocked(key)) {
    return NextResponse.json({ error: "Too many wrong attempts. Please wait 15 minutes and try again." }, { status: 429 });
  }

  const user = await prisma.user.findUnique({ where: { id: auth.session.userId }, select: { passwordHash: true } });
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    recordFailure(key);
    return NextResponse.json(
      { error: "Your current password is not correct.", fieldErrors: { currentPassword: ["Not correct"] } },
      { status: 400 },
    );
  }
  clearFailures(key);

  await prisma.user.update({
    where: { id: auth.session.userId },
    data: { passwordHash: await bcrypt.hash(newPassword, 12) },
  });
  return NextResponse.json({ ok: true });
}
