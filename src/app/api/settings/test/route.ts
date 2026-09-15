import { NextResponse } from "next/server";
import { testConnection } from "@/lib/ai/client";
import { apiRoute, requireApiUser } from "@/lib/auth/guard";
import { runContextFor } from "@/lib/context";

export const dynamic = "force-dynamic";

export const POST = apiRoute(async () => {
  const user = await requireApiUser();
  return NextResponse.json(await testConnection(await runContextFor(user.id)));
});
