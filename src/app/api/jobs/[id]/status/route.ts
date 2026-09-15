import { NextResponse } from "next/server";
import { apiRoute, requireApiUser } from "@/lib/auth/guard";
import { readOwnedJob } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * The small response the job page polls while work is running.
 *
 * The full job document carries every scraped competitor page and runs to a
 * few hundred kilobytes. Polling that every couple of seconds for half an hour
 * would move a hundred megabytes for one job, so progress is served on its own
 * and the document is fetched only when a tab actually needs it.
 */
export const GET = apiRoute(async (_request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireApiUser();
  const { id } = await ctx.params;
  const job = await readOwnedJob(id, user.id);
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });

  return NextResponse.json(
    {
      id: job.id,
      status: job.status,
      updatedAt: job.updatedAt,
      steps: job.steps,
      warnings: job.warnings,
      error: job.error,
      decision: job.decision,
      aiEnabled: job.aiEnabled,
      editedAt: job.editedAt,
      costEstimate: job.costEstimate,
      // Enough for the page to know which tabs to offer without the payload.
      has: {
        score: Boolean(job.score),
        brief: Boolean(job.brief),
        outline: Boolean(job.outline),
        draft: Boolean(job.draft),
        finalContent: Boolean(job.finalContent),
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
});
