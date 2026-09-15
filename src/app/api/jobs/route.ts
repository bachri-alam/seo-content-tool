import { NextResponse } from "next/server";
import { CONTENT_TYPES, COUNTRIES, DEPTHS, LANGUAGES } from "@/lib/catalog";
import { apiRoute, requireApiUser } from "@/lib/auth/guard";
import { runContextFor } from "@/lib/context";
import { createJob, LIVE_STATUSES, startResearch } from "@/lib/pipeline";
import { aiConfigured } from "@/lib/ai/client";
import { resolveSerpProvider } from "@/lib/settings";
import { countRunningJobs, listJobs } from "@/lib/store";
import type { GenerationDepth, UserContentType } from "@/lib/types";

export const dynamic = "force-dynamic";

/** One person cannot tie up the server with unlimited simultaneous research. */
const MAX_CONCURRENT_JOBS = 2;

export const GET = apiRoute(async () => {
  const user = await requireApiUser();
  return NextResponse.json({ jobs: await listJobs(user.id) });
});

export const POST = apiRoute(async (request: Request) => {
  const user = await requireApiUser();

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const keyword = String(body.keyword ?? "").trim();
  const country = String(body.country ?? "");
  const contentType = String(body.contentType ?? "");
  const language = String(body.language ?? "");
  const depth = String(body.depth ?? "full");

  if (keyword.length < 2) {
    return NextResponse.json(
      { error: "Please enter a target keyword.", errorKey: "jobs.keywordRequired" },
      { status: 400 },
    );
  }
  if (keyword.length > 200) {
    return NextResponse.json({ error: "Keyword is too long.", errorKey: "jobs.keywordTooLong" }, { status: 400 });
  }
  if (!COUNTRIES.some((c) => c.code === country)) {
    return NextResponse.json({ error: "Unknown target country." }, { status: 400 });
  }
  if (!LANGUAGES.some((l) => l.code === language)) {
    return NextResponse.json({ error: "Unknown content language." }, { status: 400 });
  }
  if (!CONTENT_TYPES.some((c) => c.value === contentType)) {
    return NextResponse.json({ error: "Unknown content type." }, { status: 400 });
  }
  if (!DEPTHS.some((d) => d.value === depth)) {
    return NextResponse.json({ error: "Unknown generation depth." }, { status: 400 });
  }

  const running = await countRunningJobs(user.id, LIVE_STATUSES);
  if (running >= MAX_CONCURRENT_JOBS) {
    return NextResponse.json(
      {
        error: `You already have ${running} research jobs running. Wait for one to finish before starting another.`,
        errorKey: "jobs.tooManyRunning",
      },
      { status: 429 },
    );
  }

  const ctx = await runContextFor(user.id);

  // A job with no search provider and no model would fail several minutes in,
  // after the person had already waited. Say so before anything starts.
  const manualUrls = Array.isArray(body.manualUrls)
    ? (body.manualUrls as unknown[])
        .map((u) => String(u).trim())
        .filter((u) => /^https?:\/\//i.test(u))
        .slice(0, 10)
    : [];

  if (!manualUrls.length && resolveSerpProvider(ctx.settings) === "keyless") {
    return NextResponse.json(
      {
        error:
          "No search provider is set up yet. Add a Serper key in Settings, or paste the ranking URLs yourself.",
        errorKey: "jobs.noSerpProvider",
      },
      { status: 400 },
    );
  }
  if (!aiConfigured(ctx.settings)) {
    return NextResponse.json(
      {
        error: "No AI provider is set up yet. Add a key in Settings to generate anything.",
        errorKey: "jobs.noAiProvider",
      },
      { status: 400 },
    );
  }

  const job = await createJob(ctx, {
    keyword,
    country,
    contentType: contentType as UserContentType,
    language,
    depth: depth as GenerationDepth,
    deepMode: Boolean(body.deepMode),
    manualUrls,
  });

  await startResearch(job.id);
  return NextResponse.json({ id: job.id }, { status: 201 });
});
