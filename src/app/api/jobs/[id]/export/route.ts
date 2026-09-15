import { NextResponse } from "next/server";
import { artifactFor, ARTIFACTS, contentTypeFor, isArtifactName } from "@/lib/artifacts";
import { apiRoute, requireApiUser } from "@/lib/auth/guard";
import { readOwnedJob } from "@/lib/store";
import type { Job } from "@/lib/types";

export const dynamic = "force-dynamic";

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "research"
  );
}

function bundle(job: Job): string {
  const lines: string[] = [];
  const p = (s: string) => lines.push(s);
  p(`# SEO Research Bundle: ${job.input.keyword}`);
  p("");
  p(`- Job ID: ${job.id}`);
  p(`- Created: ${job.createdAt}`);
  p(`- SERP region: ${job.input.countryLabel}`);
  p(`- Content type: ${job.input.contentTypeLabel}`);
  p(`- Language: ${job.input.languageLabel}`);
  p(`- SERP provider: ${job.serpProvider ?? "-"}`);
  p("");

  if (job.score) {
    p("## Content Fit Score");
    p("");
    p(
      `**${job.score.score}%** (${job.score.verdict}), ${job.score.matchedCount}/${job.score.evaluatedCount} ranking pages match "${job.input.contentTypeLabel}".`,
    );
    p("");
    p("| Rank | Domain | Detected type | Weight | Match | Delta |");
    p("| --- | --- | --- | --- | --- | --- |");
    for (const l of job.score.lines) {
      p(
        `| ${l.rank} | ${l.domain} | ${l.detectedType} | ${l.weight}% | ${l.match ? "yes" : "no"} | ${l.delta > 0 ? "+" : ""}${l.delta}% |`,
      );
    }
    p("");
  }

  if (job.intent) {
    p("## Intent");
    p("");
    p(
      `- Search intent: ${job.intent.searchIntent.primary} (${job.intent.searchIntent.confidence}%), ${job.intent.searchIntent.explanation}`,
    );
    p(
      `- User intent: ${job.intent.userIntent.primary} (${job.intent.userIntent.confidence}%), ${job.intent.userIntent.explanation}`,
    );
    p("");
  }

  if (job.serp?.length) {
    p("## SERP");
    p("");
    for (const r of job.serp) p(`${r.rank}. [${r.title}](${r.url}), ${r.domain}`);
    p("");
  }

  if (job.brief) {
    p("## SEO Brief");
    p("");
    p("```json");
    p(JSON.stringify(job.brief, null, 2));
    p("```");
    p("");
  }
  if (job.outline) {
    p("## Outline");
    p("");
    p("```json");
    p(JSON.stringify(job.outline, null, 2));
    p("```");
    p("");
  }
  if (job.finalContent || job.draft) {
    p("## Final Content");
    p("");
    p(job.finalContent ?? job.draft ?? "");
  }
  return lines.join("\n");
}

export const GET = apiRoute(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireApiUser();
  const { id } = await ctx.params;
  const job = await readOwnedJob(id, user.id);
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });

  const file = new URL(request.url).searchParams.get("file") ?? "bundle.md";
  const base = slugify(job.input.keyword);

  if (file === "bundle.md") {
    return new NextResponse(bundle(job), {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${base}-research-bundle.md"`,
      },
    });
  }

  if (!isArtifactName(file)) {
    return NextResponse.json(
      { error: `Unknown export file. Expected one of: ${ARTIFACTS.join(", ")}` },
      { status: 400 },
    );
  }

  const content = await artifactFor(job, file);
  if (content === null) {
    return NextResponse.json({ error: "This job has not produced that yet." }, { status: 404 });
  }

  return new NextResponse(content, {
    headers: {
      "Content-Type": contentTypeFor(file),
      "Content-Disposition": `attachment; filename="${base}-${file}"`,
    },
  });
});
