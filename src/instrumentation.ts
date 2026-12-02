export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startDigestScheduler } = await import("./instrumentation-node");
    await startDigestScheduler();
  }
}
