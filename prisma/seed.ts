import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

/**
 * Creates the first admin and logistics accounts from environment variables.
 * Safe to run on every start: existing accounts are skipped, and a missing
 * password only prints a warning so it never stops the app from starting.
 * Passwords come only from env vars, so none are stored in the code.
 */
const prisma = new PrismaClient();

function readPassword(...names: string[]): string | null {
  for (const name of names) {
    const value = process.env[name];
    if (value && value.length >= 8 && value !== "set-a-strong-password") return value;
  }
  return null;
}

async function ensureUser(opts: {
  name: string;
  email: string;
  role: "ADMIN" | "LOGISTICS";
  passwordVars: string[];
}) {
  const email = opts.email.toLowerCase();
  const label = opts.role.toLowerCase();

  if (await prisma.user.findUnique({ where: { email } })) {
    console.log(`- ${label} ${email} already exists, skipped`);
    return;
  }

  const password = readPassword(...opts.passwordVars);
  if (!password) {
    console.warn(`! ${label} account not created: set ${opts.passwordVars[0]} (8+ characters) to create it.`);
    return;
  }

  await prisma.user.create({
    data: { name: opts.name, email, role: opts.role, passwordHash: await bcrypt.hash(password, 12) },
  });
  console.log(`+ created ${label} ${email}`);
}

async function main() {
  await ensureUser({
    name: "PMC Admin",
    email: process.env.SEED_ADMIN_EMAIL ?? "admin@pmc.local",
    role: "ADMIN",
    passwordVars: ["SEED_ADMIN_PASSWORD"],
  });
  await ensureUser({
    name: "Logistics Desk",
    // Older SEED_CONCIERGE_* names are still accepted so existing deploy settings keep working.
    email: process.env.SEED_LOGISTICS_EMAIL ?? process.env.SEED_CONCIERGE_EMAIL ?? "logistics@pmc.local",
    role: "LOGISTICS",
    passwordVars: ["SEED_LOGISTICS_PASSWORD", "SEED_CONCIERGE_PASSWORD"],
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
