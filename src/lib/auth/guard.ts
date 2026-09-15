import { redirect } from "next/navigation";
import { getSessionUser, type SessionUser } from "./session";

export class Unauthorized extends Error {
  constructor() {
    super("You need to be signed in to do that.");
    this.name = "Unauthorized";
  }
}

/** For route handlers. Throws, and `apiRoute` turns that into a 401. */
export async function requireApiUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new Unauthorized();
  return user;
}

/** For pages. Sends the visitor to sign in and brings them back afterwards. */
export async function requireUser(returnTo?: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    redirect(returnTo ? `/signin?next=${encodeURIComponent(returnTo)}` : "/signin");
  }
  return user;
}

/**
 * The address the browser actually used.
 *
 * Behind a reverse proxy the URL this process sees is the internal one it was
 * forwarded to, so comparing against `request.url` rejects every genuine
 * request the moment the app is deployed. The proxy reports the address the
 * browser asked for in `x-forwarded-host`; `host` is what a direct connection
 * carries; `request.url` stays as the last resort.
 *
 * Trusting the forwarded header is safe for this check: a page cannot make a
 * browser send it on a cross site request without a preflight this app never
 * approves, and anyone able to set it by hand is not carrying a victim's
 * cookies in the first place.
 */
function publicHost(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-host");
  const first = forwarded?.split(",")[0]?.trim();
  if (first) return first;
  const host = request.headers.get("host")?.trim();
  if (host) return host;
  return new URL(request.url).host;
}

/**
 * A cross site form post cannot read the response, but it can still cause a
 * write. The session cookie is already sameSite lax; this rejects the rest.
 */
export function sameOrigin(request: Request): boolean {
  if (request.method === "GET" || request.method === "HEAD") return true;
  const origin = request.headers.get("origin");
  if (!origin) return true; // Not sent by same origin form posts in some browsers.
  try {
    return new URL(origin).host === publicHost(request);
  } catch {
    return false;
  }
}

type Handler<C> = (request: Request, context: C) => Promise<Response>;

/** Wraps a route handler so an unauthenticated call answers 401 instead of crashing. */
export function apiRoute<C>(handler: Handler<C>): Handler<C> {
  return async (request, context) => {
    if (!sameOrigin(request)) {
      return Response.json({ error: "This request did not come from this site." }, { status: 403 });
    }
    try {
      return await handler(request, context);
    } catch (err) {
      if (err instanceof Unauthorized) {
        return Response.json({ error: err.message, errorKey: "auth.required" }, { status: 401 });
      }
      throw err;
    }
  };
}
