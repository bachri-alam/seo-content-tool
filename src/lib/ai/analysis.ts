import { z } from "zod";
import { INTERNAL_TYPES, getContentType } from "../catalog";
import type {
  ContentFitScore,
  ContentOutline,
  IntentSummary,
  JobInput,
  PageAnalysis,
  QaReport,
  ScrapedPage,
  SeoBrief,
  SerpResult,
} from "../types";
import type { RunContext } from "../context";
import { callJson, callText, type Usage } from "./client";
import { loadPrompt, render } from "./prompts";

const str = z.string();
const strArray = z.array(z.string()).default([]);

/* ------------------------- 1. Per-page deep analysis ---------------------- */
const PageAnalysisSchema = z.object({
  searchIntent: str.default(""),
  userIntent: str.default(""),
  contentType: z.enum(INTERNAL_TYPES as [string, ...string[]]).default("article"),
  contentAngle: str.default(""),
  mainTopic: str.default(""),
  h1: str.default(""),
  headingStructure: strArray,
  entities: strArray,
  semanticConcepts: strArray,
  relatedQueries: strArray,
  painPoints: strArray,
  solutions: strArray,
  contentFormat: str.default(""),
  faq: strArray,
  contentDepth: str.default(""),
  uniqueValue: str.default(""),
  weaknesses: strArray,
  contentGaps: strArray,
  geoCharacteristics: strArray,
});

const PER_PAGE_CHARS = 14000;

export async function analyzePage(
  ctx: RunContext,
  page: ScrapedPage,
  input: JobInput,
  usage: Usage,
): Promise<PageAnalysis> {
  if (!page.ok || !page.content) {
    return { rank: page.rank, url: page.url, ok: false, error: page.error ?? "Not scraped" };
  }
  const template = await loadPrompt("02-page-analyzer.md");
  const prompt = render(template, {
    keyword: input.keyword,
    country: input.countryLabel,
    language: input.languageLabel,
    rank: page.rank,
    url: page.finalUrl ?? page.url,
    metaTitle: page.metaTitle ?? "",
    metaDescription: page.metaDescription ?? "",
    h1: page.h1 ?? "",
    schemaTypes: (page.schemaTypes ?? []).join(", "),
    wordCount: page.wordCount ?? 0,
    headings: (page.headings ?? [])
      .slice(0, 60)
      .map((h) => `H${h.level}: ${h.text}`)
      .join("\n"),
    content: page.content.slice(0, PER_PAGE_CHARS),
  });

  try {
    const parsed = await callJson({
      ctx,
      tier: "fast",
      system:
        "You are an expert SEO content intelligence analyst. You extract the strategic characteristics that explain why a page ranks. You never rewrite or copy the page.",
      prompt,
      schema: PageAnalysisSchema,
      maxTokens: 12000,
      temperature: 0.2,
      usage,
      label: `analyze rank ${page.rank}`,
    });
    return {
      rank: page.rank,
      url: page.finalUrl ?? page.url,
      ok: true,
      wordCount: page.wordCount,
      ...parsed,
    } as PageAnalysis;
  } catch (err) {
    return { rank: page.rank, url: page.url, ok: false, error: (err as Error).message };
  }
}

/* --------------------------- 2. SERP intent summary ----------------------- */
const IntentSchema = z.object({
  searchIntent: z.object({
    primary: str,
    confidence: z.number().min(0).max(100),
    explanation: str.default(""),
  }),
  userIntent: z.object({
    primary: str,
    confidence: z.number().min(0).max(100),
    explanation: str.default(""),
  }),
  dominantContentType: str.default(""),
});

export function heuristicIntent(
  keyword: string,
  serp: SerpResult[],
  reason = "no AI analysis available",
): IntentSummary {
  const k = keyword.toLowerCase();
  let primary = "Informational";
  let explanation = "The query asks for knowledge rather than a transaction.";
  if (/\b(beli|jual|harga|price|buy|order|pesan|diskon|promo|murah|sewa|booking)\b/.test(k)) {
    primary = "Transactional";
    explanation = "The query contains commercial purchase language.";
  } else if (/\b(terbaik|best|top|review|ulasan|vs|banding|rekomendasi|alternatif)\b/.test(k)) {
    primary = "Commercial investigation";
    explanation = "The query compares or evaluates options before a decision.";
  } else if (/\b(login|masuk|website resmi|official site)\b/.test(k) || serp.length < 3) {
    primary = "Navigational";
    explanation = "The query targets a specific destination.";
  }
  return {
    searchIntent: { primary, confidence: 60, explanation: `${explanation} (heuristic, ${reason})` },
    userIntent: {
      primary: "Find a practical, trustworthy answer quickly",
      confidence: 55,
      explanation: `Derived from the query wording without AI analysis (${reason}).`,
    },
  };
}

export async function summarizeIntent(
  ctx: RunContext,
  input: JobInput,
  serp: SerpResult[],
  analyses: PageAnalysis[],
  usage: Usage,
): Promise<IntentSummary> {
  const template = await loadPrompt("03-intent-summary.md");
  const serpBlock = serp.map((r) => `#${r.rank} ${r.title}\n${r.url}\n${r.snippet}`).join("\n\n");
  const analysisBlock = analyses
    .filter((a) => a.ok)
    .map(
      (a) =>
        `#${a.rank} intent=${a.searchIntent ?? "?"} | user=${a.userIntent ?? "?"} | angle=${a.contentAngle ?? "?"} | topic=${a.mainTopic ?? "?"}`,
    )
    .join("\n");

  const parsed = await callJson({
    ctx,
    tier: "fast",
    system: "You are a senior SEO analyst determining the dominant intent behind a SERP.",
    prompt: render(template, {
      keyword: input.keyword,
      country: input.countryLabel,
      language: input.languageLabel,
      contentType: input.contentTypeLabel,
      serpBlock,
      analysisBlock,
    }),
    schema: IntentSchema,
    maxTokens: 8000,
    temperature: 0.2,
    usage,
    label: "intent summary",
  });
  return parsed as IntentSummary;
}

/* --------------------- 3. Aggregate competitor intelligence --------------- */
const AggregateSchema = z.object({
  dominantSearchIntent: str.default(""),
  dominantUserIntent: str.default(""),
  dominantContentType: str.default(""),
  dominantContentAngle: str.default(""),
  commonTopics: strArray,
  commonEntities: strArray,
  commonSemanticConcepts: strArray,
  commonQueries: strArray,
  commonPainPoints: strArray,
  commonSolutions: strArray,
  headingPatterns: strArray,
  contentFormats: strArray,
  faqTopics: strArray,
  typicalContentDepth: str.default(""),
  titlePatterns: strArray,
  metaTitlePatterns: strArray,
  metaDescriptionPatterns: strArray,
  slugPatterns: strArray,
  keywordAndEntityOverlap: strArray,
  contentGaps: strArray,
  competitorGaps: strArray,
  opportunities: strArray,
  geoOpportunities: strArray,
  differentiationStrategy: str.default(""),
});

export type AggregateIntelligence = z.infer<typeof AggregateSchema>;

/** Builds the competitor corpus block used by the aggregate prompt. */
export function buildCompetitorCorpus(
  pages: ScrapedPage[],
  analyses: PageAnalysis[],
  deepMode: boolean,
): string {
  const byRank = new Map(analyses.map((a) => [a.rank, a]));
  const perPageChars = deepMode ? 22000 : 7000;
  const blocks: string[] = [];

  for (const page of pages.sort((a, b) => a.rank - b.rank)) {
    const a = byRank.get(page.rank);
    if (!page.ok) {
      blocks.push(
        `RANK ${page.rank}\nURL: ${page.url}\nSTATUS: not accessible (${page.error ?? "failed"})`,
      );
      continue;
    }
    const structured = a?.ok
      ? [
          `SEARCH INTENT: ${a.searchIntent ?? "-"}`,
          `USER INTENT: ${a.userIntent ?? "-"}`,
          `ANGLE: ${a.contentAngle ?? "-"}`,
          `ENTITIES: ${(a.entities ?? []).join(", ")}`,
          `SEMANTIC CONCEPTS: ${(a.semanticConcepts ?? []).join(", ")}`,
          `RELATED QUERIES: ${(a.relatedQueries ?? []).join(" | ")}`,
          `PAIN POINTS: ${(a.painPoints ?? []).join(" | ")}`,
          `SOLUTIONS: ${(a.solutions ?? []).join(" | ")}`,
          `FAQ: ${(a.faq ?? []).join(" | ")}`,
          `WEAKNESSES: ${(a.weaknesses ?? []).join(" | ")}`,
        ].join("\n")
      : "STRUCTURED ANALYSIS: unavailable";

    blocks.push(
      [
        `RANK ${page.rank}`,
        `URL: ${page.finalUrl ?? page.url}`,
        `META TITLE: ${page.metaTitle ?? "-"}`,
        `META DESCRIPTION: ${page.metaDescription ?? "-"}`,
        `H1: ${page.h1 ?? "-"}`,
        `SLUG: ${slugOf(page.finalUrl ?? page.url)}`,
        `WORD COUNT: ${page.wordCount ?? 0}`,
        `SCHEMA: ${(page.schemaTypes ?? []).join(", ") || "-"}`,
        `HEADING OUTLINE:\n${
          (page.headings ?? [])
            .slice(0, 40)
            .map((h) => `${" ".repeat(Math.max(0, h.level - 1))}H${h.level}: ${h.text}`)
            .join("\n") || "-"
        }`,
        structured,
        `CONTENT:\n${(page.content ?? "").slice(0, perPageChars)}`,
      ].join("\n"),
    );
  }
  return blocks.join("\n\n***\n\n");
}

function slugOf(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return "";
  }
}

export async function aggregateIntelligence(
  ctx: RunContext,
  input: JobInput,
  corpus: string,
  score: ContentFitScore,
  usage: Usage,
): Promise<AggregateIntelligence> {
  const template = await loadPrompt("04-aggregate.md");
  const prompt = render(template, {
    keyword: input.keyword,
    country: input.countryLabel,
    language: input.languageLabel,
    contentType: input.contentTypeLabel,
    fitScore: score.score,
    distribution: score.distribution
      .map((d) => `${d.type}: ${d.count}/${score.evaluatedCount}`)
      .join(", "),
    corpus,
  });

  return callJson({
    ctx,
    tier: "smart",
    system:
      "You are a God-level SEO researcher and content strategist. You reverse-engineer why pages win a SERP and turn that into an actionable benchmark. You never plagiarise competitor wording.",
    prompt,
    schema: AggregateSchema,
    maxTokens: 32000,
    temperature: 0.3,
    usage,
    label: "aggregate intelligence",
  });
}

/* -------------------------------- 4. Brief -------------------------------- */
export const BriefSchema = z.object({
  topic: str,
  introSuggestion: str,
  mainKeyword: str,
  relatedKeywords: strArray,
  metaTitleSuggestions: strArray,
  metaDescriptionSuggestions: strArray,
  h1Suggestions: strArray,
  slugSuggestion: str.default(""),
  painPoints: strArray,
  solutions: strArray,
  searchIntent: str.default(""),
  userIntent: str.default(""),
  contentAngle: str.default(""),
  semanticQueries: strArray,
  entityQueries: strArray,
  contentGap: strArray,
  competitorGap: strArray,
  keywordCoverage: z.array(z.object({ term: str, note: str.default("") })).default([]),
  contentFormat: str.default(""),
  headingFormat: strArray,
  faq: z.array(z.object({ question: str, answerDirection: str.default("") })).default([]),
});

export async function generateBrief(
  ctx: RunContext,
  input: JobInput,
  aggregate: AggregateIntelligence,
  intent: IntentSummary,
  usage: Usage,
): Promise<SeoBrief> {
  const template = await loadPrompt("05-brief.md");
  const prompt = render(template, {
    keyword: input.keyword,
    country: input.countryLabel,
    language: input.languageLabel,
    contentType: input.contentTypeLabel,
    contentSpec: getContentType(input.contentType).writerSpec,
    searchIntent: `${intent.searchIntent.primary} (${intent.searchIntent.confidence}%), ${intent.searchIntent.explanation}`,
    userIntent: `${intent.userIntent.primary} (${intent.userIntent.confidence}%), ${intent.userIntent.explanation}`,
    aggregate: JSON.stringify(aggregate, null, 2),
  });

  return callJson({
    ctx,
    tier: "smart",
    system:
      "You are a God-level SEO researcher producing a production-ready content brief. Every field must be specific, actionable and written in the target language where it is user-facing copy.",
    prompt,
    schema: BriefSchema,
    maxTokens: 32000,
    temperature: 0.4,
    usage,
    label: "SEO brief",
  }) as Promise<SeoBrief>;
}

/* ------------------------------- 5. Outline -------------------------------- */
export const OutlineSchema = z.object({
  title: str,
  h1: str,
  metaTitle: str.default(""),
  metaDescription: str.default(""),
  slug: str.default(""),
  estimatedWordCount: z.number().default(1500),
  sections: z
    .array(
      z.object({
        heading: str,
        level: z.number().min(1).max(4).default(2),
        purpose: str.default(""),
        keyPoints: strArray,
        entities: strArray,
        queries: strArray,
        recommendedWords: z.number().default(200),
      }),
    )
    .min(1),
  faq: z.array(z.object({ question: str, answerDirection: str.default("") })).default([]),
  closingNote: str.default(""),
});

export async function generateOutline(
  ctx: RunContext,
  input: JobInput,
  brief: SeoBrief,
  usage: Usage,
): Promise<ContentOutline> {
  const template = await loadPrompt("06-outline.md");
  const prompt = render(template, {
    keyword: input.keyword,
    country: input.countryLabel,
    language: input.languageLabel,
    contentType: input.contentTypeLabel,
    contentSpec: getContentType(input.contentType).writerSpec,
    brief: JSON.stringify(brief, null, 2),
  });

  return callJson({
    ctx,
    tier: "smart",
    system:
      "You are a consultant-level SEO content strategist. You design outlines that satisfy intent, cover entities and beat competitor gaps.",
    prompt,
    schema: OutlineSchema,
    maxTokens: 24000,
    temperature: 0.4,
    usage,
    label: "content outline",
  }) as Promise<ContentOutline>;
}

/* -------------------------------- 6. Draft --------------------------------- */
export async function writeDraft(
  ctx: RunContext,
  input: JobInput,
  brief: SeoBrief,
  outline: ContentOutline,
  usage: Usage,
): Promise<string> {
  const template = await loadPrompt("07-writer.md");
  const prompt = render(template, {
    keyword: input.keyword,
    country: input.countryLabel,
    language: input.languageLabel,
    contentType: input.contentTypeLabel,
    contentSpec: getContentType(input.contentType).writerSpec,
    brief: JSON.stringify(brief, null, 2),
    outline: JSON.stringify(outline, null, 2),
  });

  return callText({
    ctx,
    tier: "smart",
    system:
      "You are an expert SEO content writer and native speaker of the target language. You write original, genuinely useful content that satisfies search intent without keyword stuffing.",
    prompt,
    maxTokens: 32000,
    temperature: 0.7,
    usage,
    label: "Draft writing",
  });
}

/* ------------------------- 7. QA + final optimisation ---------------------- */
const QaSchema = z.object({
  score: z.number().min(0).max(100),
  issues: strArray,
  recommendations: strArray,
  checks: z.array(z.object({ name: str, passed: z.boolean(), note: str.default("") })).default([]),
});

export async function qaContent(
  ctx: RunContext,
  input: JobInput,
  brief: SeoBrief,
  draft: string,
  usage: Usage,
): Promise<QaReport> {
  const template = await loadPrompt("08-optimizer.md");
  const prompt = render(template, {
    keyword: input.keyword,
    country: input.countryLabel,
    language: input.languageLabel,
    contentType: input.contentTypeLabel,
    brief: JSON.stringify(brief, null, 2),
    draft: draft.slice(0, 60000),
  });

  return callJson({
    ctx,
    tier: "smart",
    system:
      "You are a strict SEO quality assurance auditor. You score honestly and flag real problems.",
    prompt,
    schema: QaSchema,
    maxTokens: 24000,
    temperature: 0.2,
    usage,
    label: "SEO QA",
  }) as Promise<QaReport>;
}

export async function optimizeContent(
  ctx: RunContext,
  input: JobInput,
  brief: SeoBrief,
  outline: ContentOutline,
  draft: string,
  qa: QaReport,
  usage: Usage,
): Promise<string> {
  const template = await loadPrompt("09-refine.md");
  const prompt = render(template, {
    keyword: input.keyword,
    country: input.countryLabel,
    language: input.languageLabel,
    contentType: input.contentTypeLabel,
    contentSpec: getContentType(input.contentType).writerSpec,
    brief: JSON.stringify(brief, null, 2),
    outline: JSON.stringify(outline, null, 2),
    issues: qa.issues.map((i) => `- ${i}`).join("\n"),
    recommendations: qa.recommendations.map((r) => `- ${r}`).join("\n"),
    draft,
  });

  return callText({
    ctx,
    tier: "smart",
    system:
      "You are a senior SEO editor. You fix the flagged issues while preserving everything that already works. You return the complete corrected content only.",
    prompt,
    maxTokens: 32000,
    temperature: 0.5,
    usage,
    label: "Final polish",
  });
}
