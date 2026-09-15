import { getSettings, type AppSettings } from "./settings";

/**
 * Who a piece of work belongs to, and the settings it runs with.
 *
 * A research job runs for many minutes after the request that started it has
 * returned, so identity cannot come from the request. It is rebuilt from the
 * job record instead, which makes the first run, a later continue and a
 * recovery after restart all resolve the same way.
 *
 * The settings are read once when a run starts. Changing a key while a job is
 * in flight therefore affects the next run, not the one already going.
 */
export interface RunContext {
  userId: string;
  settings: AppSettings;
}

export async function runContextFor(userId: string): Promise<RunContext> {
  return { userId, settings: await getSettings(userId) };
}
