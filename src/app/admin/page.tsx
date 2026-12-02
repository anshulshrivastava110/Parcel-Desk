import { prisma } from "@/lib/db";
import { requirePageRole } from "@/lib/auth";
import { startOfLast7Days, startOfToday } from "@/lib/dates";
import { AppHeader } from "@/components/AppHeader";
import { ADMIN_NAV } from "./nav";
import { Dashboard, type ParcelRow } from "./Dashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await requirePageRole(["ADMIN"]);

  const [parcels, receivedToday, receivedWeek] = await Promise.all([
    prisma.parcel.findMany({
      where: { deletedAt: null },
      orderBy: { receivedAt: "desc" },
      include: { receivedBy: { select: { name: true } } },
    }),
    // "Received" counts include parcels already cleared from the dashboard.
    prisma.parcel.count({ where: { receivedAt: { gte: startOfToday() } } }),
    prisma.parcel.count({ where: { receivedAt: { gte: startOfLast7Days() } } }),
  ]);

  const rows: ParcelRow[] = parcels.map((p) => ({
    id: p.id,
    refCode: p.refCode,
    itemName: p.itemName,
    quantity: p.quantity,
    sender: p.sender,
    recipient: p.recipient,
    courier: p.courier,
    trackingNumber: p.trackingNumber,
    project: p.project,
    notes: p.notes,
    receivedAt: p.receivedAt.toISOString(),
    receivedBy: p.receivedBy.name,
    collectedAt: p.collectedAt?.toISOString() ?? null,
    collectedBy: p.collectedBy,
  }));

  const stats = {
    today: receivedToday,
    inStore: rows.filter((r) => !r.collectedAt).length,
    week: receivedWeek,
    projects: new Set(rows.map((r) => r.project).filter(Boolean)).size,
  };

  return (
    <>
      <AppHeader name={session.name} roleLabel="Admin" nav={ADMIN_NAV} />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <Dashboard parcels={rows} stats={stats} adminName={session.name} />
      </main>
    </>
  );
}
