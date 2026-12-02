/**
 * npm run digest:preview  -> writes storage/digest-preview.html (no email sent)
 * npm run digest:send     -> sends the digest right now to DIGEST_TO (ignores the time and the once-a-day rule)
 */
import { writeFile, mkdir } from "fs/promises";
import { buildDigest, digestConfigured, sendDigest } from "../src/lib/digest";

async function main() {
  const digest = await buildDigest();
  if (process.argv[2] === "send") {
    if (!digestConfigured()) throw new Error("Set SMTP_HOST, MAIL_FROM and DIGEST_TO in .env first.");
    await sendDigest(digest);
    console.log(`Sent digest with ${digest.count} parcel(s) to ${process.env.DIGEST_TO}`);
    return;
  }
  // Inline images are broken in a plain browser, so swap cid: for data: URLs in the preview.
  let html = digest.html;
  for (const a of digest.attachments) {
    html = html.replaceAll(`cid:${a.cid}`, `data:${a.contentType};base64,${a.content.toString("base64")}`);
  }
  await mkdir("storage", { recursive: true });
  await writeFile("storage/digest-preview.html", html);
  console.log(`Subject: ${digest.subject}\n${digest.count} parcel(s). Preview: storage/digest-preview.html`);
}
main().then(
  () => process.exit(0),
  (e) => {
    console.error(e.message ?? e);
    process.exit(1);
  },
);
