import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/auth/guard";
import { clear, clientAddress, hit } from "@/lib/auth/rateLimit";
import { createSession } from "@/lib/auth/session";
import { authenticate, normalizeEmail } from "@/lib/auth/users";

export const dynamic = "force-dynamic";

const WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "This request did not come from this site." }, { status: 403 });
  }

  let body: { email?: string; password?: string };
  try {
    body = (await request.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const email = normalizeEmail(String(body.email ?? ""));
  const password = String(body.password ?? "");
  if (!email || !password) {
    return NextResponse.json({ error: "Email or password is incorrect." }, { status: 400 });
  }

  // Two buckets. The per email one is what actually protects an account,
  // because rotating addresses cannot evade it.
  const byEmail = hit(`signin:email:${email}`, 8, WINDOW_MS);
  const byAddress = hit(`signin:ip:${clientAddress(request)}`, 20, WINDOW_MS);
  if (!byEmail.ok || !byAddress.ok) {
    const retry = Math.max(byEmail.retryAfterSeconds, byAddress.retryAfterSeconds);
    return NextResponse.json(
      { error: "Too many attempts. Wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(retry) } },
    );
  }

  const account = await authenticate(email, password);
  if (!account) {
    return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  }

  clear(`signin:email:${email}`);
  await createSession(account.id, request.headers.get("user-agent") ?? undefined);
  return NextResponse.json({ id: account.id, name: account.name });
}
