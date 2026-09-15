import { NextResponse } from "next/server";
import { BriefSchema, OutlineSchema } from "@/lib/ai/analysis";
import { apiRoute, requireApiUser } from "@/lib/auth/guard";
import { deleteOwnedJob, readOwnedJob, writeJob } from "@/lib/store";
import type { ContentOutline, SeoBrief } from "@/lib/types";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const GET = apiRoute(async (_request: Request, ctx: Ctx) => {
  const user = await requireApiUser();
  const { id } = await ctx.params;
  const job = await readOwnedJob(id, user.id);
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
  return NextResponse.json(job, { headers: { "Cache-Control": "no-store" } });
});

export const DELETE = apiRoute(async (_request: Request, ctx: Ctx) => {
  const user = await requireApiUser();
  const { id } = await ctx.params;
  const removed = await deleteOwnedJob(id, user.id);
  if (!removed) return NextResponse.json({ error: "Job not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
});

/**
 * Saves edits to a generated artifact. Sending null for a field removes it,
 * which is how the interface deletes a result somebody does not want to keep.
 */
export const PATCH = apiRoute(async (request: Request, ctx: Ctx) => {
  const user = await requireApiUser();
  const { id } = await ctx.params;
  const job = await readOwnedJob(id, user.id);
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if ("brief" in body) {
    if (body.brief === null) {
      delete job.brief;
    } else {
      const parsed = BriefSchema.safeParse(body.brief);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: `Brief rejected: ${parsed.error.issues
              .slice(0, 3)
              .map((i) => `${i.path.join(".")} ${i.message}`)
              .join("; ")}`,
          },
          { status: 400 },
        );
      }
      job.brief = parsed.data as SeoBrief;
    }
  }

  if ("outline" in body) {
    if (body.outline === null) {
      delete job.outline;
    } else {
      const parsed = OutlineSchema.safeParse(body.outline);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: `Outline rejected: ${parsed.error.issues
              .slice(0, 3)
              .map((i) => `${i.path.join(".")} ${i.message}`)
              .join("; ")}`,
          },
          { status: 400 },
        );
      }
      job.outline = parsed.data as ContentOutline;
    }
  }

  for (const field of ["draft", "finalContent"] as const) {
    if (!(field in body)) continue;
    const value = body[field];
    if (value === null) {
      delete job[field];
      continue;
    }
    if (typeof value !== "string") {
      return NextResponse.json({ error: `${field} must be a string` }, { status: 400 });
    }
    job[field] = value;
  }

  job.updatedAt = new Date().toISOString();
  job.editedAt = new Date().toISOString();
  await writeJob(job);
  return NextResponse.json({ ok: true, updatedAt: job.updatedAt });
});
