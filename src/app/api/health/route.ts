import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Public, because the host checks it. It deliberately says nothing about who
 * is signed in or how anything is configured.
 */
export async function GET() {
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
