/** Starts the evening-digest scheduler once when the server boots. */
export async function startDigestScheduler() {
  const g = globalThis as { __digestTimer?: NodeJS.Timeout };
  if (g.__digestTimer) return;

  const { digestConfigured, runDigestIfDue } = await import("./lib/digest");
  if (!digestConfigured()) {
    console.log("[digest] disabled (set SMTP_HOST, MAIL_FROM and DIGEST_TO to enable)");
    return;
  }
  console.log(`[digest] scheduled daily at ${process.env.DIGEST_TIME ?? "19:00"} (${process.env.TZ ?? "server time"})`);

  let lastFailure = 0;
  g.__digestTimer = setInterval(async () => {
    // After a failure, wait 10 minutes before trying again.
    if (Date.now() - lastFailure < 10 * 60_000) return;
    try {
      const r = await runDigestIfDue();
      if (r === "sent" || r === "empty") console.log(`[digest] ${r}`);
    } catch (e) {
      lastFailure = Date.now();
      console.error("[digest] failed:", e);
    }
  }, 60_000);
}
