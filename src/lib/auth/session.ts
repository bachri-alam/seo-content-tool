import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { query } from "../db";

export const SESSION_COOKIE = "sid";
const LIFETIME_DAYS = 30;
// The job page polls every couple of seconds for up to an hour, so the sliding
// expiry is only written once an hour rather than once per request.
const REFRESH_AFTER_MS = 60 * 60 * 1000;

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  phone: string;
}

/** The cookie holds the token; only its hash is stored, so a database dump carries no usable session. */
function fingerprint(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string, userAgent?: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + LIFETIME_DAYS * 24 * 60 * 60 * 1000);

  await query("insert into sessions (id, user_id, expires_at, user_agent) values ($1,$2,$3,$4)", [
    fingerprint(token),
    userId,
    expires.toISOString(),
    userAgent?.slice(0, 300) ?? null,
  ]);

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await query("delete from sessions where id = $1", [fingerprint(token)]);
  jar.delete(SESSION_COOKIE);
}

/** Signs out every other device, which is what a password change has to do. */
export async function destroyOtherSessions(userId: string): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  await query("delete from sessions where user_id = $1 and id <> $2", [
    userId,
    token ? fingerprint(token) : "",
  ]);
}

interface SessionRow {
  id: string;
  user_id: string;
  name: string;
  email: string;
  phone: string;
  last_seen_at: Date | string;
}

/**
 * Wrapped in React's cache so a layout, a page and a route handler in the same
 * request share one lookup rather than three.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const { rows } = await query<SessionRow>(
    `select s.id, s.user_id, s.last_seen_at, u.name, u.email, u.phone
     from sessions s
     join users u on u.id = s.user_id
     where s.id = $1 and s.expires_at > now()`,
    [fingerprint(token)],
  );
  if (!rows.length) return null;

  const row = rows[0];
  const lastSeen = new Date(row.last_seen_at).getTime();
  if (Date.now() - lastSeen > REFRESH_AFTER_MS) {
    const expires = new Date(Date.now() + LIFETIME_DAYS * 24 * 60 * 60 * 1000);
    await query("update sessions set last_seen_at = now(), expires_at = $2 where id = $1", [
      row.id,
      expires.toISOString(),
    ]);
  }

  return { id: row.user_id, name: row.name, email: row.email, phone: row.phone };
});

export async function purgeExpiredSessions(): Promise<void> {
  await query("delete from sessions where expires_at < now()");
}
