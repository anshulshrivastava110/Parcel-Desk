import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function upsertUser(name: string, email: string, password: string, role: "ADMIN" | "LOGISTICS") {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`- ${role.toLowerCase()} ${email} already exists, skipped`);
    return;
  }
  await prisma.user.create({
    data: { name, email, role, passwordHash: await bcrypt.hash(password, 12) },
  });
  console.log(`+ created ${role.toLowerCase()} ${email}`);
}

// Passwords come only from .env so none are stored in the code.
function requiredPassword(name: string) {
  const value = process.env[name];
  if (!value || value.length < 8 || value === "set-a-strong-password") {
    throw new Error(`Set ${name} in .env to a password of at least 8 characters before seeding.`);
  }
  return value;
}

async function main() {
  await upsertUser(
    "PMC Admin",
    (process.env.SEED_ADMIN_EMAIL ?? "admin@pmc.local").toLowerCase(),
    requiredPassword("SEED_ADMIN_PASSWORD"),
    "ADMIN",
  );
  await upsertUser(
    "Logistics Desk",
    // Older SEED_CONCIERGE_* names are still accepted so existing deploy settings keep working.
    (process.env.SEED_LOGISTICS_EMAIL ?? process.env.SEED_CONCIERGE_EMAIL ?? "logistics@pmc.local").toLowerCase(),
    requiredPassword(process.env.SEED_LOGISTICS_PASSWORD ? "SEED_LOGISTICS_PASSWORD" : "SEED_CONCIERGE_PASSWORD"),
    "LOGISTICS",
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
