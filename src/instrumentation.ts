/**
 * Runs once when the server starts.
 *
 * Everything that has to be true before the first request is checked here, so
 * a misconfigured deploy fails loudly at boot rather than looking healthy and
 * breaking the first time somebody opens Settings.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { migrate } = await import("./lib/migrate");
  const { reclaimStaleJobs } = await import("./lib/pipeline");
  const { purgeExpiredSessions } = await import("./lib/auth/session");
  const { dbLabel } = await import("./lib/db");
  const { assertAppSecret } = await import("./lib/crypto");

  try {
    // Checked here rather than on first use, so a server with no secret never
    // passes its health check while being unable to store anyone's API keys.
    assertAppSecret();

    const ran = await migrate();
    const where = await dbLabel();

    // Always logged, not only when a migration runs, because knowing which
    // database the server actually attached to is the difference between a
    // working deploy and one that quietly throws its data away.
    console.log(`[db] connected to the ${where} database`);
    if (ran.length) console.log(`[db] applied ${ran.length} migration(s)`);

    const stranded = await reclaimStaleJobs();
    if (stranded) console.log(`[jobs] marked ${stranded} interrupted job(s) as stopped`);

    await purgeExpiredSessions();
  } catch (err) {
    console.error(`[startup] ${(err as Error).message}`);
    throw err;
  }
}
