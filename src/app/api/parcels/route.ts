import { NextResponse, type NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireApiRole } from "@/lib/auth";
import { deleteParcelsSchema, parcelSchema, type ParcelInput } from "@/lib/validation";
import { PhotoError, savePhoto } from "@/lib/storage";

const FIELDS = ["itemName", "quantity", "sender", "recipient", "courier", "trackingNumber", "project", "notes"] as const;

/** Creates a parcel entry (logistics intake). Expects multipart form data with a `photo` file. */
export async function POST(req: NextRequest) {
  const auth = await requireApiRole(["LOGISTICS", "ADMIN"]);
  if (auth.error) return auth.error;

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Could not read the form. Please try again." }, { status: 400 });
  }

  const raw: Record<string, unknown> = {};
  for (const f of FIELDS) {
    const v = form.get(f);
    if (typeof v === "string") raw[f] = v;
  }
  const parsed = parcelSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please fix the highlighted fields.", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const photo = form.get("photo");
  if (!(photo instanceof File)) {
    return NextResponse.json(
      { error: "Please take a photo of the parcel.", fieldErrors: { photo: ["Photo is required"] } },
      { status: 400 },
    );
  }

  let saved: { fileName: string; mime: string };
  try {
    saved = await savePhoto(photo);
  } catch (e) {
    if (e instanceof PhotoError) {
      return NextResponse.json({ error: e.message, fieldErrors: { photo: [e.message] } }, { status: 400 });
    }
    throw e;
  }

  const parcel = await createWithRefCode(parsed.data, saved, auth.session.userId);
  return NextResponse.json({ id: parcel.id, refCode: parcel.refCode }, { status: 201 });
}

/** Builds a readable reference like PMC-261126-007 (date + daily sequence). */
async function createWithRefCode(
  data: ParcelInput,
  photo: { fileName: string; mime: string },
  userId: string,
) {
  const now = new Date();
  const prefix = `PMC-${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}${String(
    now.getDate(),
  ).padStart(2, "0")}-`;

  for (let attempt = 0; attempt < 5; attempt++) {
    const count = await prisma.parcel.count({ where: { refCode: { startsWith: prefix } } });
    const refCode = `${prefix}${String(count + 1 + attempt).padStart(3, "0")}`;
    try {
      return await prisma.parcel.create({
        data: { ...data, refCode, photoFile: photo.fileName, photoMime: photo.mime, receivedById: userId },
        select: { id: true, refCode: true },
      });
    } catch (e) {
      const isDuplicate = e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
      if (!isDuplicate) throw e;
    }
  }
  throw new Error("Could not generate a unique reference code");
}

/** Removes one or more parcels from the dashboard (admin only). Kept in the DB for audit. */
export async function DELETE(req: NextRequest) {
  const auth = await requireApiRole(["ADMIN"]);
  if (auth.error) return auth.error;

  const parsed = deleteParcelsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Nothing selected to delete." }, { status: 400 });
  }

  const result = await prisma.parcel.updateMany({
    where: { id: { in: parsed.data.ids }, deletedAt: null },
    data: { deletedAt: new Date(), deletedById: auth.session.userId },
  });
  return NextResponse.json({ deleted: result.count });
}
