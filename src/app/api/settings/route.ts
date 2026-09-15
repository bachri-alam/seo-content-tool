import { NextResponse } from "next/server";
import { apiRoute, requireApiUser } from "@/lib/auth/guard";
import { getSettingsStatus, saveSettings, type AppSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const GET = apiRoute(async () => {
  const user = await requireApiUser();
  return NextResponse.json(await getSettingsStatus(user.id), {
    headers: { "Cache-Control": "no-store" },
  });
});

const STRING_KEYS: (keyof AppSettings)[] = [
  "aiProvider",
  "anthropicApiKey",
  "anthropicWorkspaceId",
  "openaiLabel",
  "openaiBaseUrl",
  "openaiApiKey",
  "openaiModelFast",
  "openaiModelSmart",
  "modelFast",
  "modelSmart",
  "serpProvider",
  "serperApiKey",
  "serpApiKey",
  "dataForSeoLogin",
  "dataForSeoPassword",
  "firecrawlApiKey",
];

export const POST = apiRoute(async (request: Request) => {
  const user = await requireApiUser();

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const patch: Partial<AppSettings> = {};
  for (const key of STRING_KEYS) {
    const value = body[key];
    // An omitted key keeps the stored value; an explicit empty string clears it.
    if (typeof value === "string") (patch as Record<string, unknown>)[key] = value.trim();
  }
  if (typeof body.scrapeConcurrency === "number") {
    patch.scrapeConcurrency = Math.max(1, Math.min(10, Math.round(body.scrapeConcurrency)));
  }
  if (typeof body.openaiConcurrency === "number") {
    patch.openaiConcurrency = Math.max(1, Math.min(8, Math.round(body.openaiConcurrency)));
  }
  if (typeof body.openaiTimeoutMs === "number") {
    patch.openaiTimeoutMs = Math.max(30000, Math.min(1_800_000, Math.round(body.openaiTimeoutMs)));
  }

  await saveSettings(user.id, patch);
  return NextResponse.json(await getSettingsStatus(user.id));
});
