import { prisma } from "@/lib/db";
import { requirePageRole } from "@/lib/auth";
import { startOfToday } from "@/lib/dates";
import { AppHeader } from "@/components/AppHeader";
import { ParcelForm } from "./ParcelForm";
import { TodayList } from "./TodayList";

export const dynamic = "force-dynamic";

export default async function LogisticsPage() {
  // Logistics-only screen. Admins are sent to their dashboard.
  const session = await requirePageRole(["LOGISTICS"]);

  const [mine, projectRows] = await Promise.all([
    prisma.parcel.findMany({
      where: {
        deletedAt: null,
        receivedById: session.userId,
        OR: [{ receivedAt: { gte: startOfToday() } }, { collectedAt: null }],
      },
      orderBy: { receivedAt: "desc" },
      select: { id: true, refCode: true, itemName: true, recipient: true, sender: true, receivedAt: true, collectedAt: true, collectedBy: true },
    }),
    prisma.parcel.findMany({
      where: { deletedAt: null, project: { not: "" } },
      distinct: ["project"],
      select: { project: true },
      orderBy: { receivedAt: "desc" },
      take: 50,
    }),
  ]);

  return (
    <>
      <AppHeader name={session.name} roleLabel="Logistics" />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-[1.75rem] font-bold tracking-tight text-slate-900 sm:text-4xl">Log a new parcel</h1>
          <p className="mt-2 text-lg text-slate-500">Take a photo, fill in the details, and press Submit.</p>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
          <ParcelForm projects={projectRows.map((p) => p.project)} />
          <aside className="lg:sticky lg:top-28">
            <TodayList items={mine.map((p) => ({ ...p, receivedAt: p.receivedAt.toISOString(), collectedAt: p.collectedAt?.toISOString() ?? null }))} />
          </aside>
        </div>
      </main>
    </>
  );
}
