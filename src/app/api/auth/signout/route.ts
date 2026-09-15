import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/auth/guard";
import { destroySession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "This request did not come from this site." }, { status: 403 });
  }
  await destroySession();
  return NextResponse.json({ ok: true });
}
