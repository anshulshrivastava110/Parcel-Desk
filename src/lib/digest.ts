import { readFile } from "fs/promises";
import path from "path";
import nodemailer from "nodemailer";
import { prisma } from "./db";
import { startOfToday } from "./dates";
import { digestHtml, digestSubject, digestText, type DigestContext, type DigestParcel } from "./digest-template";

const SAFE_NAME = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

export function digestConfigured(): boolean {
  return !!process.env.SMTP_HOST && !!process.env.MAIL_FROM && !!process.env.DIGEST_TO;
}

/** Local (server timezone) yyyy-mm-dd. */
export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Collects the parcels that are still with logistics and builds the email. */
export async function buildDigest(now = new Date()) {
  const uploadDir = path.resolve(process.env.UPLOAD_DIR ?? "./storage/uploads");
  const rows = await prisma.parcel.findMany({
    where: { deletedAt: null, collectedAt: null },
    orderBy: { receivedAt: "asc" },
    include: { receivedBy: { select: { name: true } } },
    take: 200,
  });

  const attachments: { filename: string; content: Buffer; cid: string; contentType: string }[] = [];
  const parcels: (DigestParcel & { isToday: boolean })[] = [];
  for (const p of rows) {
    let cid: string | null = null;
    if (SAFE_NAME.test(p.photoFile)) {
      try {
        const content = await readFile(path.join(uploadDir, p.photoFile));
        cid = `p${attachments.length}@parcel`;
        attachments.push({ filename: p.photoFile, content, cid, contentType: p.photoMime });
      } catch {
        /* photo missing: send without it */
      }
    }
    parcels.push({
      refCode: p.refCode,
      itemName: p.itemName,
      quantity: p.quantity,
      sender: p.sender,
      recipient: p.recipient,
      project: p.project,
      courier: p.courier,
      trackingNumber: p.trackingNumber,
      notes: p.notes,
      receivedAt: p.receivedAt,
      loggedBy: p.receivedBy.name,
      cid,
      isToday: p.receivedAt >= startOfToday(now),
    });
  }
  const ctx: DigestContext = {
    date: now,
    today: parcels.filter((p) => p.isToday),
    earlier: parcels.filter((p) => !p.isToday),
  };
  return {
    count: parcels.length,
    subject: digestSubject(ctx),
    html: digestHtml(ctx),
    text: digestText(ctx),
    attachments,
  };
}

export async function sendDigest(digest: Awaited<ReturnType<typeof buildDigest>>) {
  const port = Number(process.env.SMTP_PORT ?? 587);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  await transport.sendMail({
    from: process.env.MAIL_FROM,
    to: process.env.DIGEST_TO,
    cc: process.env.DIGEST_CC || undefined,
    subject: digest.subject,
    text: digest.text,
    html: digest.html,
    attachments: digest.attachments,
  });
}

/** Sends today's digest once, if it is past DIGEST_TIME and it has not been handled yet. */
export async function runDigestIfDue(now = new Date()): Promise<"sent" | "empty" | "not-due" | "already" | "off"> {
  if (!digestConfigured()) return "off";
  const [h, m] = (process.env.DIGEST_TIME ?? "19:00").split(":").map(Number);
  if (now.getHours() * 60 + now.getMinutes() < (h || 0) * 60 + (m || 0)) return "not-due";

  const day = dayKey(now);
  if (await prisma.digestLog.findUnique({ where: { day } })) return "already";

  const digest = await buildDigest(now);
  if (digest.count === 0) {
    await prisma.digestLog.create({ data: { day, count: 0 } }).catch(() => {});
    return "empty";
  }
  // Claim the day first so two processes cannot both send; release it if sending fails.
  try {
    await prisma.digestLog.create({ data: { day, count: digest.count } });
  } catch {
    return "already";
  }
  try {
    await sendDigest(digest);
  } catch (e) {
    await prisma.digestLog.delete({ where: { day } }).catch(() => {});
    throw e;
  }
  return "sent";
}
