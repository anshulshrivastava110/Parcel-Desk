import { prisma } from "@/lib/db";
import { requirePageRole } from "@/lib/auth";
import { AppHeader } from "@/components/AppHeader";
import { ADMIN_NAV } from "../nav";
import { UsersManager } from "./UsersManager";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const session = await requirePageRole(["ADMIN"]);
  const users = await prisma.user.findMany({
    orderBy: [{ active: "desc" }, { role: "asc" }, { name: "asc" }],
    select: { id: true, name: true, email: true, role: true, active: true },
  });

  return (
    <>
      <AppHeader name={session.name} roleLabel="Admin" nav={ADMIN_NAV} />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <UsersManager users={users} currentUserId={session.userId} />
      </main>
    </>
  );
}
