import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/session";

/**
 * A cookie presence check, nothing more.
 *
 * The real check happens where the data is read, because only that layer can
 * tell whether a session is still valid and which account it belongs to. This
 * exists so a signed out visitor is sent to the sign in page instead of seeing
 * a page shell that immediately fails.
 */
export function proxy(request: NextRequest) {
  const signedIn = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
  if (signedIn) return NextResponse.next();

  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: "You need to be signed in to do that.", errorKey: "auth.required" },
      { status: 401 },
    );
  }

  const target = new URL("/signin", request.url);
  target.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(target);
}

export const config = {
  // An explicit list, so the landing page, the tutorial, the auth pages and
  // every static asset stay public by construction rather than by regex.
  matcher: [
    "/history/:path*",
    "/jobs/:path*",
    "/settings/:path*",
    "/account/:path*",
    "/api/jobs/:path*",
    "/api/settings/:path*",
  ],
};
