import { query } from "./db";
import type { Job, JobSummary } from "./types";

/**
 * Jobs live in Postgres. The flat columns beside the document are deliberate
 * duplicates of fields inside it, so the history list never has to read a
 * document that can be several hundred kilobytes just to show one row.
 */

interface JobRow {
  doc: string;
}

interface SummaryRow {
  id: string;
  created_at: Date | string;
  status: string;
  keyword: string;
  country_label: string;
  content_type_label: string;
  language_label: string;
  depth: string | null;
  score: number | string | null;
  country: string;
  content_type: string;
  language: string;
}

/**
 * Concurrent steps of one run each hold their own reference to the job and
 * write the whole document, so writes are still serialised per job id. The
 * database makes each write atomic; this queue is what stops two in flight
 * steps from overwriting each other's fields.
 */
const writeQueues = new Map<string, Promise<void>>();

export async function writeJob(job: Job): Promise<void> {
  const snapshot = JSON.stringify(job);
  const previous = writeQueues.get(job.id) ?? Promise.resolve();

  const next = previous
    .catch(() => {})
    .then(async () => {
      const { rows } = await query<{ version: string }>(
        `insert into jobs (
           id, user_id, created_at, updated_at, status, keyword,
           country, content_type, language,
           country_label, content_type_label, language_label, depth, score, doc
         )
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         on conflict (id) do update set
           updated_at = excluded.updated_at,
           status = excluded.status,
           depth = excluded.depth,
           score = excluded.score,
           doc = excluded.doc,
           version = jobs.version + 1
         where jobs.user_id = excluded.user_id
         returning version`,
        [
          job.id,
          job.userId,
          job.createdAt,
          job.updatedAt,
          job.status,
          job.input.keyword,
          job.input.country,
          job.input.contentType,
          job.input.language,
          job.input.countryLabel,
          job.input.contentTypeLabel,
          job.input.languageLabel,
          job.input.depth ?? null,
          job.score?.score ?? null,
          snapshot,
        ],
      );
      if (!rows.length) {
        throw new Error(`Refused to write job ${job.id}: it belongs to a different account.`);
      }
    });

  writeQueues.set(job.id, next.then(() => {}, () => {}));
  try {
    await next;
  } finally {
    const current = writeQueues.get(job.id);
    if (current && current === writeQueues.get(job.id)) writeQueues.delete(job.id);
  }
}

/** Reads without an ownership check. For the pipeline only, never for a route. */
export async function readJob(id: string): Promise<Job | null> {
  const { rows } = await query<JobRow>("select doc from jobs where id = $1", [id]);
  return rows.length ? (JSON.parse(rows[0].doc) as Job) : null;
}

/**
 * The ownership predicate lives in SQL, so "not found" and "not yours" are the
 * same answer and a job id cannot be probed.
 */
export async function readOwnedJob(id: string, userId: string): Promise<Job | null> {
  const { rows } = await query<JobRow>("select doc from jobs where id = $1 and user_id = $2", [
    id,
    userId,
  ]);
  return rows.length ? (JSON.parse(rows[0].doc) as Job) : null;
}

export async function listJobs(userId: string, limit = 100): Promise<JobSummary[]> {
  const { rows } = await query<SummaryRow>(
    `select id, created_at, status, keyword, country, content_type, language,
            country_label, content_type_label, language_label, depth, score
     from jobs
     where user_id = $1
     order by created_at desc
     limit $2`,
    [userId, limit],
  );

  return rows.map((r) => ({
    id: r.id,
    createdAt: new Date(r.created_at).toISOString(),
    status: r.status as JobSummary["status"],
    keyword: r.keyword,
    country: r.country,
    contentType: r.content_type,
    language: r.language,
    depth: r.depth ?? undefined,
    countryLabel: r.country_label,
    contentTypeLabel: r.content_type_label,
    languageLabel: r.language_label,
    score: r.score === null ? undefined : Number(r.score),
  }));
}

export async function deleteOwnedJob(id: string, userId: string): Promise<boolean> {
  const { rows } = await query<{ id: string }>(
    "delete from jobs where id = $1 and user_id = $2 returning id",
    [id, userId],
  );
  return rows.length > 0;
}

export async function countRunningJobs(userId: string, statuses: string[]): Promise<number> {
  const { rows } = await query<{ count: string }>(
    `select count(*)::int as count from jobs where user_id = $1 and status = any($2)`,
    [userId, statuses],
  );
  return Number(rows[0]?.count ?? 0);
}

/* ------------------------------ worker claims ----------------------------- */

const STALE_AFTER = "90 seconds";

/** Takes the job for this worker, or returns false if another one holds it. */
export async function claimJob(id: string, workerId: string): Promise<boolean> {
  const { rows } = await query<{ id: string }>(
    `update jobs
     set claimed_by = $2, heartbeat_at = now()
     where id = $1
       and (claimed_by is null or heartbeat_at < now() - interval '${STALE_AFTER}')
     returning id`,
    [id, workerId],
  );
  return rows.length > 0;
}

export async function heartbeatJob(id: string, workerId: string): Promise<void> {
  await query("update jobs set heartbeat_at = now() where id = $1 and claimed_by = $2", [
    id,
    workerId,
  ]);
}

export async function releaseJob(id: string, workerId: string): Promise<void> {
  await query(
    "update jobs set claimed_by = null, heartbeat_at = null where id = $1 and claimed_by = $2",
    [id, workerId],
  );
}

/** Job ids that were mid run when their worker disappeared. */
export async function findStaleJobs(liveStatuses: string[]): Promise<string[]> {
  const { rows } = await query<{ id: string }>(
    `select id from jobs
     where status = any($1)
       and (claimed_by is null or heartbeat_at < now() - interval '${STALE_AFTER}')`,
    [liveStatuses],
  );
  return rows.map((r) => r.id);
}
