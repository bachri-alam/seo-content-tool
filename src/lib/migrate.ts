import fs from "node:fs/promises";
import path from "node:path";
import { query, withTx } from "./db";

const MIGRATIONS_DIR = path.join(process.cwd(), "migrations");
const LOCK_KEY = 8127346;

/**
 * Applies any migration file that has not run yet.
 *
 * A zero downtime deploy briefly runs the old and the new container at the
 * same time, so this takes an advisory lock first. Two processes racing the
 * same `create table` otherwise produces a confusing crash loop.
 */
export async function migrate(): Promise<string[]> {
  await query(
    `create table if not exists _migrations (
       name text primary key,
       applied_at timestamptz not null default now()
     )`,
  );

  let locked = false;
  try {
    await query("select pg_advisory_lock($1)", [LOCK_KEY]);
    locked = true;
  } catch {
    // The embedded backend runs in a single process and has no advisory locks.
  }

  try {
    const files = (await fs.readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith(".sql")).sort();
    const { rows } = await query<{ name: string }>("select name from _migrations");
    const applied = new Set(rows.map((r) => r.name));
    const ran: string[] = [];

    for (const file of files) {
      if (applied.has(file)) continue;
      const body = await fs.readFile(path.join(MIGRATIONS_DIR, file), "utf8");
      await withTx(async (tx) => {
        await tx.exec(body);
        await tx.query("insert into _migrations (name) values ($1)", [file]);
      });
      ran.push(file);
    }
    return ran;
  } finally {
    if (locked) await query("select pg_advisory_unlock($1)", [LOCK_KEY]).catch(() => {});
  }
}
