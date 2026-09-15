import { NextResponse } from "next/server";
import { apiRoute, requireApiUser } from "@/lib/auth/guard";
import { DEPTHS } from "@/lib/catalog";
import { startGeneration, type GenerationStage } from "@/lib/pipeline";
import { readOwnedJob } from "@/lib/store";
import type { GenerationDepth } from "@/lib/types";

export const dynamic = "force-dynamic";

const STAGES = ["aggregate", "brief", "outline", "draft", "qa"];

export const POST = apiRoute(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireApiUser();
  const { id } = await ctx.params;

  const job = await readOwnedJob(id, user.id);
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
  if (!job.score) {
    return NextResponse.json({ error: "Research phase has not finished yet." }, { status: 409 });
  }

  let depth: GenerationDepth | undefined;
  let restartFrom: GenerationStage | undefined;
  try {
    const body = (await request.json()) as { depth?: string; restartFrom?: string };
    if (body?.depth && DEPTHS.some((d) => d.value === body.depth)) {
      depth = body.depth as GenerationDepth;
    }
    if (body?.restartFrom && STAGES.includes(body.restartFrom)) {
      restartFrom = body.restartFrom as GenerationStage;
    }
  } catch {
    // No body means "use the depth chosen when the job was created".
  }

  const started = await startGeneration(id, { depth, restartFrom });
  if (!started) {
    return NextResponse.json(
      { error: "This job is already running.", errorKey: "jobs.alreadyRunning" },
      { status: 409 },
    );
  }
  return NextResponse.json({ ok: true });
});
