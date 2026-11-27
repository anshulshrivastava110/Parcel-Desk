// Edge-safe session helpers (used by middleware and server code).
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "pmc_session";
export const SESSION_MAX_AGE = 60 * 60 * 12; // 12 hours

export type Role = "ADMIN" | "LOGISTICS";

export interface SessionPayload {
  userId: string;
  name: string;
  role: Role;
}

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET is missing or shorter than 32 characters. See .env.example.");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(payload: SessionPayload) {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secretKey());
}

export async function verifySessionToken(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    const { userId, name, role } = payload;
    if (typeof userId !== "string" || typeof name !== "string") return null;
    if (role !== "ADMIN" && role !== "LOGISTICS") return null;
    return { userId, name, role };
  } catch {
    return null;
  }
}

export function homeFor(role: Role) {
  return role === "ADMIN" ? "/admin" : "/logistics";
}
