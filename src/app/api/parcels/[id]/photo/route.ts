import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiRole } from "@/lib/auth";
import { readPhoto } from "@/lib/storage";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "LOGISTICS"]);
  if (auth.error) return auth.error;

  const { id } = await params;
  const parcel = await prisma.parcel.findUnique({
    where: { id },
    select: { photoFile: true, photoMime: true, receivedById: true },
  });
  // Logistics staff can only see photos of parcels they logged themselves.
  if (!parcel || (auth.session.role === "LOGISTICS" && parcel.receivedById !== auth.session.userId)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const data = await readPhoto(parcel.photoFile);
  if (!data) return NextResponse.json({ error: "Photo missing" }, { status: 404 });

  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": parcel.photoMime,
      "Cache-Control": "private, max-age=86400, immutable",
    },
  });
}
