import "server-only";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

// Photos live outside /public so only signed-in users can fetch them (via the API).
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR ?? "./storage/uploads");
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

export class PhotoError extends Error {}

function detectImageType(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { ext: "png", mime: "image/png" };
  }
  if (buf.length >= 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

export async function savePhoto(file: File): Promise<{ fileName: string; mime: string }> {
  if (file.size === 0) throw new PhotoError("The photo is empty. Please take it again.");
  if (file.size > MAX_PHOTO_BYTES) throw new PhotoError("The photo is too large (max 10 MB).");

  const buf = Buffer.from(await file.arrayBuffer());
  const type = detectImageType(buf);
  if (!type) throw new PhotoError("Only JPG, PNG or WebP photos are allowed.");

  await mkdir(UPLOAD_DIR, { recursive: true });
  const fileName = `${randomUUID()}.${type.ext}`;
  await writeFile(path.join(UPLOAD_DIR, fileName), buf);
  return { fileName, mime: type.mime };
}

const SAFE_NAME = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

export async function readPhoto(fileName: string): Promise<Buffer | null> {
  if (!SAFE_NAME.test(fileName)) return null;
  try {
    return await readFile(path.join(UPLOAD_DIR, fileName));
  } catch {
    return null;
  }
}
