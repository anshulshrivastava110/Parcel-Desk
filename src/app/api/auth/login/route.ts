import { NextResponse, type NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { createSessionToken, homeFor, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/session";
import { loginSchema } from "@/lib/validation";
import { clearFailures, isLocked, recordFailure } from "@/lib/rate-limit";

// Used to keep response time similar when the email does not exist.
const DUMMY_HASH = bcrypt.hashSync("timing-equaliser-not-a-real-password", 12);

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
  }
  const { email, password } = parsed.data;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const key = `${ip}:${email}`;

  if (isLocked(key)) {
    return NextResponse.json(
      { error: "Too many failed attempts. Please wait 15 minutes and try again." },
      { status: 429 },
    );
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok || !user.active || (user.role !== "ADMIN" && user.role !== "LOGISTICS")) {
    recordFailure(key);
    return NextResponse.json({ error: "Wrong email or password." }, { status: 401 });
  }
  clearFailures(key);

  const token = await createSessionToken({ userId: user.id, name: user.name, role: user.role });
  const res = NextResponse.json({ redirectTo: homeFor(user.role) });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // Browsers drop Secure cookies over plain HTTP. Set COOKIE_SECURE="false" only while there is no HTTPS.
    secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return res;
}
