import { NextResponse } from "next/server";
import { z } from "zod";
import { sameOrigin } from "@/lib/auth/guard";
import { clientAddress, hit } from "@/lib/auth/rateLimit";
import { createSession } from "@/lib/auth/session";
import { createUser, EmailTakenError } from "@/lib/auth/users";

export const dynamic = "force-dynamic";

const SignUp = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(80),
  email: z.string().trim().email("That does not look like an email address.").max(200),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{6,20}$/, "Please enter a phone number."),
  password: z.string().min(10, "Use at least 10 characters.").max(200),
});

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "This request did not come from this site." }, { status: 403 });
  }

  const limit = hit(`signup:${clientAddress(request)}`, 5, 60 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many accounts created from here. Try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = SignUp.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  if (parsed.data.password.toLowerCase() === parsed.data.email.toLowerCase()) {
    return NextResponse.json({ error: "Your password cannot be your email." }, { status: 400 });
  }

  try {
    const account = await createUser(parsed.data);
    await createSession(account.id, request.headers.get("user-agent") ?? undefined);
    return NextResponse.json({ id: account.id, name: account.name }, { status: 201 });
  } catch (err) {
    if (err instanceof EmailTakenError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }
}
