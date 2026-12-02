import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiRole } from "@/lib/auth";

const schema = z.object({ collectedBy: z.string().trim().min(1, "Enter who collected it").max(200) });

/** Logistics marks a parcel as handed over to the PMC person who came to collect it. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["LOGISTICS"]);
  if (auth.error) return auth.error;

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const { id } = await params;
  const result = await prisma.parcel.updateMany({
    where: { id, deletedAt: null, collectedAt: null, receivedById: auth.session.userId },
    data: { collectedAt: new Date(), collectedBy: parsed.data.collectedBy, collectedById: auth.session.userId },
  });
  if (result.count === 0) {
    return NextResponse.json({ error: "Parcel not found or already marked received." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
