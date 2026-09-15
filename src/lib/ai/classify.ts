import { z } from "zod";
import { INTERNAL_TYPES } from "../catalog";
import type { Classification, InternalContentType, ScrapedPage, SerpResult } from "../types";
import type { RunContext } from "../context";
import { callJson, type Usage } from "./client";
import { loadPrompt, render } from "./prompts";

/* --------------------------- Heuristic classifier -------------------------- */
const DOMAIN_RULES: { re: RegExp; type: InternalContentType; confidence: number }[] = [
  {
    re: /(^|\.)(youtube\.com|youtu\.be|vimeo\.com|dailymotion\.com)$/i,
    type: "video",
    confidence: 0.97,
  },
  { re: /(^|\.)(tiktok\.com)$/i, type: "video", confidence: 0.93 },
  {
    re: /(^|\.)(instagram\.com|facebook\.com|twitter\.com|x\.com|threads\.net|pinterest\.[a-z.]+|linkedin\.com)$/i,
    type: "social_post",
    confidence: 0.9,
  },
  {
    re: /(^|\.)(reddit\.com|kaskus\.co\.id|stackexchange\.com|stackoverflow\.com|discourse\.[a-z.]+|forum\.[a-z.]+)$/i,
    type: "forum",
    confidence: 0.92,
  },
  {
    re: /(^|\.)(quora\.com|answers\.[a-z.]+|brainly\.[a-z.]+|ask\.fm)$/i,
    type: "qa_community",
    confidence: 0.92,
  },
  {
    re: /(^|\.)(tripadvisor\.[a-z.]+|yelp\.[a-z.]+|booking\.com|agoda\.com|traveloka\.com|tiket\.com|pegipegi\.com|airbnb\.[a-z.]+|zomato\.com|google\.com)$/i,
    type: "directory",
    confidence: 0.85,
  },
  {
    re: /(^|\.)(tokopedia\.com|shopee\.[a-z.]+|bukalapak\.com|lazada\.[a-z.]+|amazon\.[a-z.]+|ebay\.[a-z.]+|blibli\.com|etsy\.com)$/i,
    type: "product_page",
    confidence: 0.85,
  },
  { re: /(^|\.)(wikipedia\.org|wikivoyage\.org)$/i, type: "article", confidence: 0.9 },
];

const SCHEMA_MAP: Record<string, InternalContentType> = {
  newsarticle: "news",
  blogposting: "article",
  article: "article",
  techarticle: "article",
  report: "article",
  howto: "how_to",
  recipe: "how_to",
  faqpage: "article",
  qapage: "qa_community",
  discussionforumposting: "forum",
  videoobject: "video",
  product: "product_page",
  offer: "product_page",
  collectionpage: "category_page",
  itemlist: "listicle",
  localbusiness: "landing_page",
  service: "landing_page",
  hotel: "landing_page",
  restaurant: "landing_page",
  softwareapplication: "tool_page",
  webapplication: "tool_page",
  review: "review",
  aggregaterating: "review",
};

const PATH_RULES: { re: RegExp; type: InternalContentType; weight: number }[] = [
  {
    re: /\/(blog|artikel|article|post|posts|berita|news|story|stories|read)\//i,
    type: "article",
    weight: 3,
  },
  { re: /\/(panduan|guide|guides|tutorial|belajar|learn)\//i, type: "guide", weight: 3 },
  { re: /\/(cara|how-to|howto)[-/]/i, type: "how_to", weight: 3 },
  { re: /\/(review|ulasan|reviews)\//i, type: "review", weight: 2.5 },
  { re: /\/(produk|product|products|item|jual|p)\//i, type: "product_page", weight: 2.5 },
  { re: /\/(kategori|category|categories|collections|c)\//i, type: "category_page", weight: 2.5 },
  { re: /\/(forum|thread|threads|topic|discussion|comments)\//i, type: "forum", weight: 3 },
  {
    re: /\/(directory|listing|listings|daftar|direktori|places|hotels|restaurants)\//i,
    type: "directory",
    weight: 2.5,
  },
  { re: /\/(watch|video|videos|shorts)\//i, type: "video", weight: 3 },
  {
    re: /\/(layanan|services|service|jasa|solutions|pricing|harga)\//i,
    type: "landing_page",
    weight: 2,
  },
];

const TITLE_RULES: { re: RegExp; type: InternalContentType; weight: number }[] = [
  { re: /^\s*\d{1,3}\s+\S/i, type: "listicle", weight: 2.5 },
  { re: /\b(top|best|terbaik|rekomendasi|daftar)\s+\d{1,3}\b/i, type: "listicle", weight: 2.5 },
  { re: /\b(cara|how to|tutorial|langkah|step[- ]by[- ]step)\b/i, type: "how_to", weight: 2.5 },
  {
    re: /\b(vs|versus|perbandingan|comparison|compare|dibanding)\b/i,
    type: "comparison",
    weight: 2,
  },
  { re: /\b(review|ulasan|testimoni)\b/i, type: "review", weight: 2 },
  { re: /\b(panduan|guide|complete guide|lengkap)\b/i, type: "guide", weight: 1.8 },
  {
    re: /\b(jual|beli|harga|promo|diskon|pesan sekarang|order)\b/i,
    type: "landing_page",
    weight: 1.5,
  },
];

export function heuristicClassify(
  result: SerpResult,
  page?: ScrapedPage,
): { contentType: InternalContentType; confidence: number; reason: string } {
  const scores = new Map<InternalContentType, number>();
  const reasons: string[] = [];
  const add = (t: InternalContentType, w: number, why: string) => {
    scores.set(t, (scores.get(t) ?? 0) + w);
    reasons.push(why);
  };

  for (const rule of DOMAIN_RULES) {
    if (rule.re.test(result.domain)) {
      add(rule.type, 6, `domain ${result.domain}`);
      break;
    }
  }

  let pathname = "/";
  try {
    pathname = new URL(result.url).pathname;
  } catch {
    /* keep default */
  }
  if (pathname === "/" || pathname === "") add("homepage", 3, "root URL");
  for (const rule of PATH_RULES)
    if (rule.re.test(pathname)) add(rule.type, rule.weight, `URL path ${pathname}`);
  for (const rule of TITLE_RULES)
    if (rule.re.test(result.title)) add(rule.type, rule.weight, "title pattern");

  for (const schema of page?.schemaTypes ?? []) {
    const mapped = SCHEMA_MAP[schema.toLowerCase()];
    if (mapped) add(mapped, 4, `schema.org ${schema}`);
  }

  const words = page?.wordCount ?? 0;
  if (words > 900) add("article", 2, `${words} words`);
  if (words > 0 && words < 250) add("landing_page", 1, `only ${words} words`);
  const headingCount = page?.headings?.length ?? 0;
  if (headingCount >= 6 && words > 700) add("article", 1.5, `${headingCount} headings`);

  if (!scores.size) {
    return {
      contentType: "article",
      confidence: 0.3,
      reason: "No strong signal; defaulted to article",
    };
  }
  const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1]);
  const [type, top] = ranked[0];
  const second = ranked[1]?.[1] ?? 0;
  const confidence = Math.max(0.35, Math.min(0.95, 0.45 + (top - second) / 12));
  return {
    contentType: type,
    confidence: Math.round(confidence * 100) / 100,
    reason: `Heuristic: ${[...new Set(reasons)].slice(0, 3).join(", ")}`,
  };
}

/* ------------------------------ AI classifier ------------------------------ */
const ClassificationSchema = z.object({
  contentType: z.enum(INTERNAL_TYPES as [string, ...string[]]),
  confidence: z.number().min(0).max(1),
  reason: z.string().min(3).max(400),
});

export async function classifyResult(
  ctx: RunContext,
  result: SerpResult,
  page: ScrapedPage | undefined,
  usage: Usage,
): Promise<Classification> {
  const template = await loadPrompt("01-serp-classifier.md");
  const headings = (page?.headings ?? [])
    .slice(0, 25)
    .map((h) => `H${h.level}: ${h.text}`)
    .join("\n");
  const prompt = render(template, {
    url: result.url,
    title: result.title,
    snippet: result.snippet,
    metaTitle: page?.metaTitle ?? "",
    metaDescription: page?.metaDescription ?? "",
    h1: page?.h1 ?? "",
    headings,
    schemaTypes: (page?.schemaTypes ?? []).join(", "),
    wordCount: page?.wordCount ?? 0,
    excerpt: (page?.content ?? "").slice(0, 2500),
  });

  const parsed = await callJson({
    ctx,
    tier: "fast",
    system:
      "You are an SEO SERP classification specialist. You classify search results into a fixed taxonomy with calibrated confidence.",
    prompt,
    schema: ClassificationSchema,
    maxTokens: 3000,
    temperature: 0,
    usage,
    label: `classify rank ${result.rank}`,
  });

  return {
    rank: result.rank,
    url: result.url,
    contentType: parsed.contentType as InternalContentType,
    confidence: parsed.confidence,
    reason: parsed.reason,
    source: "ai",
  };
}
