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
 * A cross site form post cannot read the response, but it can still cause a
 * write. The session cookie is already sameSite lax; this rejects the rest.
 */
export function sameOrigin(request: Request): boolean {
  if (request.method === "GET" || request.method === "HEAD") return true;
  const origin = request.headers.get("origin");
  if (!origin) return true; // Not sent by same origin form posts in some browsers.
  try {
    return new URL(origin).host === new URL(request.url).host;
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
