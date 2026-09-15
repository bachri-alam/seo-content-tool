import path from "node:path";

/**
 * One query interface over two Postgres backends.
 *
 * In production `DATABASE_URL` points at a real Postgres and the `pg` pool is
 * used. With no `DATABASE_URL` the app runs an embedded Postgres (the same
 * engine compiled to WebAssembly) against a folder on disk, so running this
 * project locally still needs nothing installed beyond Node.
 *
 * The SQL is identical either way, so nothing above this file knows which one
 * is in play.
 */

export interface QueryResult<T> {
  rows: T[];
}

export interface Queryable {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<QueryResult<T>>;
  /** Runs a script that may hold several statements. For migrations only. */
  exec(text: string): Promise<void>;
}

type Backend = Queryable & {
  transaction<T>(fn: (q: Queryable) => Promise<T>): Promise<T>;
  close(): Promise<void>;
  readonly label: string;
};

// `next dev` reloads modules; without this the pool would be recreated per edit.
const holder = globalThis as unknown as { __seoDb?: Promise<Backend> };

async function createPostgres(url: string): Promise<Backend> {
  const { Pool } = await import("pg");
  const pool = new Pool({
    connectionString: url,
    max: 10,
    idleTimeoutMillis: 20_000,
    // Railway and most managed providers terminate TLS with their own chain.
    ssl: /\blocalhost\b|\b127\.0\.0\.1\b/.test(url) ? undefined : { rejectUnauthorized: false },
  });

  return {
    label: "postgres",
    async query(text, params) {
      const result = await pool.query(text, params as unknown[]);
      return { rows: result.rows };
    },
    async exec(text) {
      // Without parameters the simple query protocol accepts several
      // statements in one round trip.
      await pool.query(text);
    },
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const out = await fn({
          async query(text, params) {
            const result = await client.query(text, params as unknown[]);
            return { rows: result.rows };
          },
          async exec(text) {
            await client.query(text);
          },
        });
        await client.query("commit");
        return out;
      } catch (err) {
        await client.query("rollback").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },
    async close() {
      await pool.end();
    },
  };
}

async function createEmbedded(): Promise<Backend> {
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.EMBEDDED_DB_DIR ?? path.join(process.cwd(), "data", "pgdata");
  const db = await PGlite.create(dir);

  return {
    label: "embedded",
    async query(text, params) {
      const result = await db.query(text, params as unknown[]);
      return { rows: result.rows as never[] };
    },
    async exec(text) {
      await db.exec(text);
    },
    async transaction(fn) {
      return db.transaction(async (tx) => {
        return fn({
          async query(text, params) {
            const result = await tx.query(text, params as unknown[]);
            return { rows: result.rows as never[] };
          },
          async exec(text) {
            await tx.exec(text);
          },
        });
      }) as Promise<never>;
    },
    async close() {
      await db.close();
    },
  };
}

export class EmbeddedInProductionError extends Error {
  constructor() {
    super(
      "DATABASE_URL is not set, so this would run on the embedded database. That database lives in the container filesystem, which is wiped on every deploy, and every account, API key and job would be lost without warning. Set DATABASE_URL to a real Postgres and start again.",
    );
    this.name = "EmbeddedInProductionError";
  }
}

/**
 * The connection is opened on first use, never at import time. Several test
 * files import the pipeline, which imports the store, which imports this file;
 * connecting eagerly would fail those tests for reasons that look unrelated.
 */
function backend(): Promise<Backend> {
  if (!holder.__seoDb) {
    const url = process.env.DATABASE_URL;
    if (!url && process.env.NODE_ENV === "production") {
      // Silently falling back here is the worst failure this file could have:
      // the app would look healthy and lose everything on the next deploy.
      throw new EmbeddedInProductionError();
    }
    holder.__seoDb = url ? createPostgres(url) : createEmbedded();
  }
  return holder.__seoDb;
}

export async function query<T = Record<string, unknown>>(
  text: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  return (await backend()).query<T>(text, params);
}

export async function exec(text: string): Promise<void> {
  return (await backend()).exec(text);
}

export async function withTx<T>(fn: (q: Queryable) => Promise<T>): Promise<T> {
  return (await backend()).transaction(fn);
}

export async function dbLabel(): Promise<string> {
  return (await backend()).label;
}

export async function closeDb(): Promise<void> {
  const pending = holder.__seoDb;
  if (!pending) return;
  holder.__seoDb = undefined;
  await (await pending).close();
}
