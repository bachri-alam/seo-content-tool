import { buildCompetitorCorpus } from "./ai/analysis";
import { loadPrompt, render } from "./ai/prompts";
import type { Job } from "./types";

/**
 * The research files a person can download.
 *
 * Nothing is stored on disk. Every one of these is a view of the job document,
 * built when it is asked for, so there is no second copy that can drift from
 * the job or be lost when the server is redeployed.
 */
export const ARTIFACTS = [
  "serp.json",
  "competitors.json",
  "classifications.json",
  "analyses.json",
  "score.json",
  "master-prompt.txt",
  "aggregate.json",
  "brief.json",
  "outline.json",
  "draft.md",
  "final.md",
  "qa.json",
] as const;

export type ArtifactName = (typeof ARTIFACTS)[number];

export function isArtifactName(value: string): value is ArtifactName {
  return (ARTIFACTS as readonly string[]).includes(value);
}

const asJson = (value: unknown): string | null =>
  value === undefined || value === null ? null : JSON.stringify(value, null, 2);

/** The prompt that carries every competitor page, for running the analysis by hand. */
export async function masterPrompt(job: Job): Promise<string | null> {
  if (!job.pages || !job.score) return null;
  const corpus = buildCompetitorCorpus(job.pages, job.analyses ?? [], job.input.deepMode);
  const template = await loadPrompt("04-aggregate.md");
  return render(template, {
    keyword: job.input.keyword,
    country: job.input.countryLabel,
    language: job.input.languageLabel,
    contentType: job.input.contentTypeLabel,
    fitScore: job.score.score,
    distribution: job.score.distribution
      .map((d) => `${d.type}: ${d.count}/${job.score?.evaluatedCount}`)
      .join(", "),
    corpus,
  });
}

/** Returns null when the job has not produced that part yet. */
export async function artifactFor(job: Job, name: ArtifactName): Promise<string | null> {
  switch (name) {
    case "serp.json":
      return asJson(job.serp);
    case "competitors.json":
      return asJson(job.pages);
    case "classifications.json":
      return asJson(job.classifications);
    case "analyses.json":
      return asJson(job.analyses);
    case "score.json":
      return job.score ? asJson({ score: job.score, intent: job.intent }) : null;
    case "master-prompt.txt":
      return masterPrompt(job);
    case "aggregate.json":
      return asJson(job.aggregate);
    case "brief.json":
      return asJson(job.brief);
    case "outline.json":
      return asJson(job.outline);
    case "draft.md":
      return job.draft ?? null;
    case "final.md":
      return job.finalContent ?? null;
    case "qa.json":
      return asJson(job.qa);
  }
}

export function contentTypeFor(name: ArtifactName): string {
  if (name.endsWith(".json")) return "application/json; charset=utf-8";
  if (name.endsWith(".md")) return "text/markdown; charset=utf-8";
  return "text/plain; charset=utf-8";
}
