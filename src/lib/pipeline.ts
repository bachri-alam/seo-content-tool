import { randomUUID } from "node:crypto";
import { depthRuns, getContentType, getCountry, getDepth, getLanguage } from "./catalog";
import { searchSerp } from "./serp";
import { scrapeAll } from "./scrape";
import { computeContentFit } from "./scoring/contentFit";
import {
  claimJob,
  findStaleJobs,
  heartbeatJob,
  readJob,
  releaseJob,
  writeJob,
} from "./store";
import { runContextFor, type RunContext } from "./context";
import { aiConfigured, emptyUsage, type Usage } from "./ai/client";
import { classifyResult, heuristicClassify } from "./ai/classify";
import {
  aggregateIntelligence,
  analyzePage,
  buildCompetitorCorpus,
  generateBrief,
  generateOutline,
  heuristicIntent,
  optimizeContent,
  qaContent,
  summarizeIntent,
  writeDraft,
} from "./ai/analysis";
import type {
  Classification,
  GenerationDepth,
  Job,
  JobInput,
  JobStep,
  PageAnalysis,
  UserContentType,
} from "./types";

const STEP_DEFS: { key: string; label: string }[] = [
  { key: "search", label: "Search Google SERP" },
  { key: "scrape", label: "Scrape ranking pages" },
  { key: "classify", label: "Classify content types" },
  { key: "analyze", label: "Analyze competitor content" },
  { key: "score", label: "Calculate content fit score" },
  { key: "aggregate", label: "Build competitor intelligence" },
  { key: "brief", label: "Generate SEO brief" },
  { key: "outline", label: "Generate content outline" },
  { key: "draft", label: "Write content draft" },
  { key: "qa", label: "SEO QA & final polish" },
];

/** Steps 0-4 are the research phase; everything after is generation. */
const RESEARCH_STEP_COUNT = 5;

/**
 * Which process is working on a job is recorded in the database, not in memory.
 * A deploy or a crash would otherwise leave a job marked as running with
 * nothing actually working on it, and the page would poll it forever.
 */
const WORKER_ID = `${process.pid}-${randomUUID().slice(0, 8)}`;
const HEARTBEAT_MS = 20_000;

/** Statuses that mean a worker should be holding this job right now. */
export const LIVE_STATUSES = [
  "pending",
  "searching",
  "scraping",
  "classifying",
  "analyzing",
  "scoring",
  "aggregating",
  "briefing",
  "outlining",
  "writing",
  "optimizing",
];

async function withClaim(jobId: string, work: () => Promise<void>): Promise<boolean> {
  if (!(await claimJob(jobId, WORKER_ID))) return false;
  const beat = setInterval(() => void heartbeatJob(jobId, WORKER_ID), HEARTBEAT_MS);
  beat.unref?.();
  void work().finally(() => {
    clearInterval(beat);
    void releaseJob(jobId, WORKER_ID);
  });
  return true;
}

/**
 * Marks jobs whose worker disappeared. They are never restarted on their own:
 * a deploy loop would otherwise re-run hours of somebody's paid model calls
 * unattended. Everything already finished is kept, so continuing costs only
 * the remaining work.
 */
export async function reclaimStaleJobs(): Promise<number> {
  const ids = await findStaleJobs(LIVE_STATUSES);
  for (const id of ids) {
    const job = await readJob(id);
    if (!job) continue;
    for (const step of job.steps) {
      if (step.status === "running") {
        step.status = "failed";
        step.detail = "The server restarted";
      }
    }
    job.status = "failed";
    job.error =
      "The server restarted while this job was running. Everything finished before that point was kept, so you can carry on from there.";
    job.updatedAt = new Date().toISOString();
    await writeJob(job);
  }
  return ids.length;
}

function newSteps(): JobStep[] {
  return STEP_DEFS.map((s) => ({ ...s, status: "pending" as const }));
}

export interface CreateJobParams {
  keyword: string;
  country: string;
  contentType: UserContentType;
  language: string;
  depth?: GenerationDepth;
  deepMode?: boolean;
  manualUrls?: string[];
}

export async function createJob(ctx: RunContext, params: CreateJobParams): Promise<Job> {
  const country = getCountry(params.country);
  const language = getLanguage(params.language);
  const contentType = getContentType(params.contentType);
  const depth = getDepth(params.depth ?? "full");

  const input: JobInput = {
    keyword: params.keyword.trim(),
    country: country.code,
    countryLabel: country.label,
    contentType: contentType.value,
    contentTypeLabel: contentType.label,
    language: language.code,
    languageLabel: language.label,
    depth: depth.value,
    depthLabel: depth.label,
    deepMode: Boolean(params.deepMode),
    manualUrls: params.manualUrls?.length ? params.manualUrls : undefined,
  };

  const job: Job = {
    // Twelve hex characters rather than eight. With many accounts the shorter
    // id reaches a realistic chance of collision.
    id: randomUUID().replace(/-/g, "").slice(0, 12),
    userId: ctx.userId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    input,
    status: "pending",
    steps: newSteps(),
    aiEnabled: aiConfigured(ctx.settings),
    warnings: [],
    costEstimate: emptyUsage(),
  };
  await writeJob(job);
  return job;
}

/* ----------------------------- step utilities ----------------------------- */
async function update(job: Job, patch: Partial<Job>): Promise<Job> {
  Object.assign(job, patch, { updatedAt: new Date().toISOString() });
  await writeJob(job);
  return job;
}

async function stepStart(job: Job, key: string, detail?: string): Promise<void> {
  const step = job.steps.find((s) => s.key === key);
  if (step) {
    step.status = "running";
    step.startedAt = new Date().toISOString();
    if (detail) step.detail = detail;
  }
  await writeJob(job);
}

async function stepDetail(job: Job, key: string, detail: string): Promise<void> {
  const step = job.steps.find((s) => s.key === key);
  if (step) step.detail = detail;
  job.updatedAt = new Date().toISOString();
  await writeJob(job);
}

async function stepDone(job: Job, key: string, detail?: string): Promise<void> {
  const step = job.steps.find((s) => s.key === key);
  if (step) {
    step.status = "done";
    step.finishedAt = new Date().toISOString();
    if (detail) step.detail = detail;
  }
  await writeJob(job);
}

async function stepFail(job: Job, key: string, message: string): Promise<void> {
  const step = job.steps.find((s) => s.key === key);
  if (step) {
    step.status = "failed";
    step.detail = message;
    step.finishedAt = new Date().toISOString();
  }
  job.status = "failed";
  job.error = message;
  await writeJob(job);
}

async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const queue = [...items];
  const out: R[] = [];
  const worker = async () => {
    for (;;) {
      const item = queue.shift();
      if (item === undefined) return;
      out.push(await fn(item));
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, worker));
  return out;
}

/* ------------------------------ research phase ---------------------------- */
export async function startResearch(jobId: string): Promise<boolean> {
  return withClaim(jobId, () => runResearch(jobId));
}

async function runResearch(jobId: string): Promise<void> {
  const job = await readJob(jobId);
  if (!job) return;
  const ctx = await runContextFor(job.userId);
  const settings = ctx.settings;
  const usage: Usage = { ...(job.costEstimate ?? emptyUsage()) };
  const useAi = aiConfigured(settings);
  job.aiEnabled = useAi;

  try {
    /* 1. SERP */
    await update(job, { status: "searching" });
    await stepStart(
      job,
      "search",
      job.input.manualUrls?.length
        ? "Using the manually supplied URL list…"
        : `Querying Google ${job.input.countryLabel}…`,
    );
    const serp = await searchSerp(
      {
        keyword: job.input.keyword,
        country: job.input.country,
        language: job.input.language,
        limit: 10,
        manualUrls: job.input.manualUrls,
      },
      settings,
    );
    if (!serp.results.length) throw new Error("No organic results returned for this keyword.");
    job.serp = serp.results;
    job.serpProvider = serp.provider;
    job.warnings.push(...serp.warnings);
    await stepDone(job, "search", `${serp.results.length} organic results via ${serp.provider}`);

    /* 2. Scrape */
    await update(job, { status: "scraping" });
    await stepStart(job, "scrape", `0/${serp.results.length} pages fetched`);
    const pages = await scrapeAll(serp.results, settings, (done, total) => {
      void stepDetail(job, "scrape", `${done}/${total} pages fetched`);
    });
    // A manual URL list has no SERP titles, take them from the scraped pages.
    for (const page of pages) {
      const entry = job.serp?.find((r) => r.rank === page.rank);
      if (entry && !entry.title && page.ok) {
        entry.title = page.metaTitle ?? page.h1 ?? entry.url;
        entry.snippet = page.metaDescription ?? "";
      }
    }
    job.pages = pages;
    const okPages = pages.filter((p) => p.ok);
    if (!okPages.length)
      throw new Error(
        "Every ranking page failed to scrape. Try another keyword or add a Firecrawl key in Settings.",
      );
    if (okPages.length < pages.length) {
      job.warnings.push(
        `${pages.length - okPages.length} of ${pages.length} pages could not be scraped (bot protection or JS-only rendering). They are still classified from SERP metadata and still count in the score.`,
      );
    }
    await stepDone(job, "scrape", `${okPages.length}/${pages.length} pages extracted`);

    /* 3. Classify */
    await update(job, { status: "classifying" });
    await stepStart(
      job,
      "classify",
      useAi ? "Classifying with AI…" : "Classifying with heuristics…",
    );
    const pageByRank = new Map(pages.map((p) => [p.rank, p]));
    let classifications: Classification[];
    const classifyErrors: string[] = [];
    if (useAi) {
      classifications = await mapLimit(serp.results, 4, async (r) => {
        try {
          return await classifyResult(ctx, r, pageByRank.get(r.rank), usage);
        } catch (err) {
          classifyErrors.push((err as Error).message);
          const h = heuristicClassify(r, pageByRank.get(r.rank));
          return { rank: r.rank, url: r.url, ...h, source: "heuristic" as const };
        }
      });
      if (classifyErrors.length) {
        job.warnings.push(
          `AI classification failed for ${classifyErrors.length} of ${serp.results.length} results, the built-in heuristic classifier was used instead. First error: ${classifyErrors[0]}`,
        );
      }
    } else {
      classifications = serp.results.map((r) => {
        const h = heuristicClassify(r, pageByRank.get(r.rank));
        return { rank: r.rank, url: r.url, ...h, source: "heuristic" as const };
      });
    }
    classifications.sort((a, b) => a.rank - b.rank);
    job.classifications = classifications;
    await stepDone(job, "classify", `${classifications.length} results classified`);

    /* 4. Per-page analysis */
    await update(job, { status: "analyzing", costEstimate: usage });
    let analyses: PageAnalysis[] = [];
    if (useAi) {
      await stepStart(job, "analyze", `0/${okPages.length} pages analyzed`);
      let done = 0;
      analyses = await mapLimit(okPages, 3, async (p) => {
        const result = await analyzePage(ctx, p, job.input, usage);
        done += 1;
        await stepDetail(job, "analyze", `${done}/${okPages.length} pages analyzed`);
        return result;
      });
      analyses.sort((a, b) => a.rank - b.rank);
      job.analyses = analyses;
      const failed = analyses.filter((a) => !a.ok);
      if (failed.length === analyses.length && analyses.length > 0) {
        job.warnings.push(
          `Every AI page analysis failed, content generation will not work until this is fixed. First error: ${failed[0].error}`,
        );
      } else if (failed.length) {
        job.warnings.push(`AI analysis failed for ${failed.length} of ${analyses.length} pages.`);
      }
      await stepDone(job, "analyze", `${analyses.length - failed.length} deep analyses complete`);
    } else {
      const step = job.steps.find((s) => s.key === "analyze");
      if (step) {
        step.status = "skipped";
        step.detail = "Skipped, no AI provider configured";
      }
      await writeJob(job);
    }

    /* 5. Score + intent */
    await update(job, { status: "scoring", costEstimate: usage });
    await stepStart(job, "score", "Applying rank weights…");
    const score = computeContentFit(job.input.contentType, classifications, serp.results);
    job.score = score;
    if (useAi) {
      try {
        job.intent = await summarizeIntent(ctx, job.input, serp.results, analyses, usage);
      } catch (err) {
        job.warnings.push(`AI intent analysis failed: ${(err as Error).message}`);
        job.intent = heuristicIntent(job.input.keyword, serp.results, "AI intent analysis failed");
      }
    } else {
      job.intent = heuristicIntent(
        job.input.keyword,
        serp.results,
        "no Anthropic API key configured",
      );
    }
    await stepDone(job, "score", `Content fit score: ${score.score}%`);


    await update(job, { status: "awaiting_decision", costEstimate: usage });
  } catch (err) {
    const message = (err as Error).message || "Unknown error";
    const activeStep = job.steps.find((s) => s.status === "running")?.key ?? "search";
    await stepFail(job, activeStep, message);
  }
}


/* ----------------------------- generation phase --------------------------- */

/** The generation stages, in the order they depend on each other. */
const STAGES = ["aggregate", "brief", "outline", "draft", "qa"] as const;
export type GenerationStage = (typeof STAGES)[number];

export interface GenerationRequest {
  depth?: GenerationDepth;
  /** Regenerate this stage and everything after it, discarding what was there. */
  restartFrom?: GenerationStage;
}

export async function startGeneration(
  jobId: string,
  request: GenerationRequest = {},
): Promise<boolean> {
  return withClaim(jobId, () => runGeneration(jobId, request));
}

function stageIndex(stage: string): number {
  return STAGES.indexOf(stage as GenerationStage);
}

/** Which stages already have a result on the job. */
export function existingStages(job: Job): Record<GenerationStage, boolean> {
  return {
    aggregate: Boolean(job.aggregate),
    brief: Boolean(job.brief),
    outline: Boolean(job.outline),
    draft: Boolean(job.draft),
    qa: Boolean(job.qa && job.finalContent),
  };
}

export type StagePlan = "run" | "keep" | "skip";

/**
 * Decides what a generation run does with each stage.
 *
 * "keep" reuses a result that is already there, including one edited by hand,
 * so continuing a job to a deeper level never rewrites earlier work. Asking to
 * restart from a stage discards it and everything derived from it, because
 * those results were built from what is being replaced.
 */
export function planGeneration(
  depth: GenerationDepth,
  have: Record<GenerationStage, boolean>,
  restartFrom?: GenerationStage,
): Record<GenerationStage, StagePlan> {
  const restartAt = restartFrom ? stageIndex(restartFrom) : Number.POSITIVE_INFINITY;
  const plan = {} as Record<GenerationStage, StagePlan>;
  for (const stage of STAGES) {
    if (!depthRuns(depth, stage)) {
      plan[stage] = "skip";
    } else if (stageIndex(stage) >= restartAt || !have[stage]) {
      plan[stage] = "run";
    } else {
      plan[stage] = "keep";
    }
  }
  return plan;
}

async function runGeneration(jobId: string, request: GenerationRequest): Promise<void> {
  const job = await readJob(jobId);
  if (!job) return;
  const ctx = await runContextFor(job.userId);
  const usage: Usage = { ...(job.costEstimate ?? emptyUsage()) };

  if (request.depth) {
    const chosen = getDepth(request.depth);
    job.input.depth = chosen.value;
    job.input.depthLabel = chosen.label;
  }
  const depth = job.input.depth ?? "full";

  // Regenerating a stage invalidates everything derived from it, so those
  // results are dropped before the run decides what still needs doing.
  const restartAt = request.restartFrom
    ? stageIndex(request.restartFrom)
    : Number.POSITIVE_INFINITY;
  if (Number.isFinite(restartAt)) {
    if (restartAt <= stageIndex("aggregate")) delete job.aggregate;
    if (restartAt <= stageIndex("brief")) delete job.brief;
    if (restartAt <= stageIndex("outline")) delete job.outline;
    if (restartAt <= stageIndex("draft")) delete job.draft;
    if (restartAt <= stageIndex("qa")) {
      delete job.qa;
      delete job.finalContent;
    }
  }

  const plan = planGeneration(depth, existingStages(job));
  const shouldRun = (stage: GenerationStage): boolean => plan[stage] === "run";

  delete job.error;
  for (const step of job.steps.slice(RESEARCH_STEP_COUNT)) {
    const stage = step.key as GenerationStage;
    if (plan[stage] === "skip") {
      step.status = "skipped";
      step.detail = "Not requested for this run";
    } else if (plan[stage] === "keep") {
      step.status = "done";
      step.detail = job.editedAt ? "Kept, including your edits" : "Kept from the earlier run";
    } else {
      step.status = "pending";
      step.detail = undefined;
    }
    delete step.startedAt;
    delete step.finishedAt;
  }
  await writeJob(job);

  try {
    if (!aiConfigured(ctx.settings)) {
      throw new Error(
        "Content generation needs an AI provider. Add one in Settings, or copy the analysis prompt from the research data tab into a chat.",
      );
    }
    if (!job.pages || !job.score) throw new Error("Research phase has not completed for this job.");

    /* 6. Combined competitor intelligence */
    if (shouldRun("aggregate")) {
      await update(job, { status: "aggregating", decision: "continue" });
      await stepStart(job, "aggregate", "Comparing the ranking pages against each other");
      const corpus = buildCompetitorCorpus(job.pages, job.analyses ?? [], job.input.deepMode);
      const aggregate = await aggregateIntelligence(ctx, job.input, corpus, job.score, usage);
      job.aggregate = aggregate as unknown as Record<string, unknown>;
      await stepDone(job, "aggregate", "Competitor findings ready");
    }

    /* 7. Brief */
    if (shouldRun("brief")) {
      await update(job, { status: "briefing", decision: "continue", costEstimate: usage });
      await stepStart(job, "brief", "Writing the brief");
      const intent =
        job.intent ?? heuristicIntent(job.input.keyword, job.serp ?? [], "not analyzed");
      const aggregate = (job.aggregate ?? {}) as Parameters<typeof generateBrief>[2];
      const brief = await generateBrief(ctx, job.input, aggregate, intent, usage);
      job.brief = brief;
      await stepDone(job, "brief", "Brief ready");
    }

    /* 8. Outline */
    if (shouldRun("outline")) {
      if (!job.brief) throw new Error("The outline needs a brief. Generate the brief first.");
      await update(job, { status: "outlining", decision: "continue", costEstimate: usage });
      await stepStart(job, "outline", "Structuring the outline");
      const outline = await generateOutline(ctx, job.input, job.brief, usage);
      job.outline = outline;
      await stepDone(job, "outline", `${outline.sections.length} sections`);
    }

    /* 9. Draft */
    if (shouldRun("draft")) {
      if (!job.brief || !job.outline) {
        throw new Error("The draft needs a brief and an outline. Generate those first.");
      }
      await update(job, { status: "writing", decision: "continue", costEstimate: usage });
      await stepStart(job, "draft", "Writing the draft");
      const draft = await writeDraft(ctx, job.input, job.brief, job.outline, usage);
      job.draft = draft;
      await stepDone(job, "draft", `${draft.split(/\s+/).length} words`);
    }

    /* 10. Audit and polish */
    if (shouldRun("qa")) {
      if (!job.brief || !job.outline || !job.draft) {
        throw new Error("The audit needs a draft. Generate the draft first.");
      }
      await update(job, { status: "optimizing", decision: "continue", costEstimate: usage });
      await stepStart(job, "qa", "Auditing the draft");
      const qa = await qaContent(ctx, job.input, job.brief, job.draft, usage);
      job.qa = qa;
      // A high score can still come with concrete defects, such as a leftover
      // [verify: ...] placeholder or a missing entity. Anything the audit
      // flagged is worth one polish pass.
      if (qa.score < 85 || qa.issues.length > 0) {
        await stepDetail(
          job,
          "qa",
          `Score ${qa.score} of 100, fixing ${qa.issues.length} issue${qa.issues.length === 1 ? "" : "s"}`,
        );
        job.finalContent = await optimizeContent(
          ctx,
          job.input,
          job.brief,
          job.outline,
          job.draft,
          qa,
          usage,
        );
      } else {
        job.finalContent = job.draft;
      }
      await stepDone(job, "qa", `Score ${qa.score} of 100`);
    } else if (depth === "draft" && job.draft && !job.finalContent) {
      // At draft depth the draft is the deliverable, so it is also the final file.
      job.finalContent = job.draft;
    }

    await update(job, { status: "completed", costEstimate: usage });
  } catch (err) {
    const message = (err as Error).message || "Unknown error";
    const activeStep = job.steps.find((s) => s.status === "running")?.key ?? "aggregate";
    job.costEstimate = usage;
    await stepFail(job, activeStep, message);
  }
}


