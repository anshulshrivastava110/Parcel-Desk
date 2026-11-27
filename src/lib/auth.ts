import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { prisma } from "./db";
import { homeFor, SESSION_COOKIE, verifySessionToken, type Role, type SessionPayload } from "./session";

/**
 * Reads the session cookie and re-checks the user in the database, so a
 * deactivated account or changed role takes effect immediately.
 */
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = await verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!token) return null;

  const user = await prisma.user.findUnique({
    where: { id: token.userId },
    select: { id: true, name: true, role: true, active: true },
  });
  if (!user || !user.active) return null;
  if (user.role !== "ADMIN" && user.role !== "CONCIERGE") return null;
  return { userId: user.id, name: user.name, role: user.role };
}

/** For pages: redirects to login or to the user's own home if the role doesn't match. */
export async function requirePageRole(roles: Role[]): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!roles.includes(session.role)) redirect(homeFor(session.role));
  return session;
}

/** For API routes: returns either the session or a ready-made error response. */
export async function requireApiRole(
  roles: Role[],
): Promise<{ session: SessionPayload; error?: never } | { session?: never; error: NextResponse }> {
  const session = await getSession();
  if (!session) {
    return { error: NextResponse.json({ error: "Please sign in again." }, { status: 401 }) };
  }
  if (!roles.includes(session.role)) {
    return { error: NextResponse.json({ error: "You don't have permission to do this." }, { status: 403 }) };
  }
  return { session };
}
