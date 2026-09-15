import { NextResponse } from "next/server";
import { apiRoute, requireApiUser } from "@/lib/auth/guard";
import { destroyOtherSessions } from "@/lib/auth/session";
import { authenticate, changePassword } from "@/lib/auth/users";

export const dynamic = "force-dynamic";

export const POST = apiRoute(async (request: Request) => {
  const user = await requireApiUser();

  let body: { current?: string; next?: string };
  try {
    body = (await request.json()) as { current?: string; next?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const current = String(body.current ?? "");
  const next = String(body.next ?? "");
  if (next.length < 10) {
    return NextResponse.json({ error: "Use at least 10 characters." }, { status: 400 });
  }
  if (!(await authenticate(user.email, current))) {
    return NextResponse.json({ error: "Your current password is not right." }, { status: 401 });
  }

  await changePassword(user.id, next);
  // A password change that leaves other devices signed in is not a control.
  await destroyOtherSessions(user.id);
  return NextResponse.json({ ok: true });
});
