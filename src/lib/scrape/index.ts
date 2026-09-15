import * as cheerio from "cheerio";
import type { AnyNode } from "domhandler";
import { JSDOM } from "jsdom";
import { Readability } from "@mozilla/readability";
import type { AppSettings } from "../settings";
import type { ScrapedPage, SerpResult } from "../types";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
const MAX_BYTES = 3_500_000;
const MAX_CONTENT_CHARS = 120_000;

/* --------------------------- HTML -> Markdown ---------------------------- */
const BLOCK_SKIP = new Set([
  "script",
  "style",
  "noscript",
  "svg",
  "canvas",
  "iframe",
  "form",
  "button",
  "nav",
  "header",
  "footer",
  "aside",
]);

function htmlToMarkdown(html: string): string {
  const $ = cheerio.load(html, null, false);
  const out: string[] = [];

  const inline = (node: AnyNode): string => {
    const $n = $(node);
    if (node.type === "text") return ($n.text() ?? "").replace(/\s+/g, " ");
    if (node.type !== "tag") return "";
    const tag = node.name.toLowerCase();
    if (BLOCK_SKIP.has(tag)) return "";
    const inner = node.children.map(inline).join("");
    switch (tag) {
      case "strong":
      case "b":
        return inner.trim() ? `**${inner.trim()}**` : "";
      case "em":
      case "i":
        return inner.trim() ? `*${inner.trim()}*` : "";
      case "code":
        return inner.trim() ? `\`${inner.trim()}\`` : "";
      case "br":
        return "\n";
      case "a": {
        const href = $n.attr("href") ?? "";
        const text = inner.trim();
        if (!text) return "";
        return href && /^https?:/i.test(href) ? `[${text}](${href})` : text;
      }
      case "img": {
        const alt = $n.attr("alt") ?? "";
        return alt ? `![${alt}]` : "";
      }
      default:
        return inner;
    }
  };

  const walk = (node: AnyNode, listDepth = 0, ordered = false, index = 0): void => {
    if (node.type === "text") {
      const t = $(node).text().replace(/\s+/g, " ").trim();
      if (t) out.push(t);
      return;
    }
    if (node.type !== "tag") return;
    const tag = node.name.toLowerCase();
    if (BLOCK_SKIP.has(tag)) return;

    switch (tag) {
      case "h1":
      case "h2":
      case "h3":
      case "h4":
      case "h5":
      case "h6": {
        const level = Number(tag[1]);
        const text = node.children.map(inline).join("").trim();
        if (text) out.push(`\n${"#".repeat(level)} ${text}\n`);
        return;
      }
      case "p": {
        const text = node.children.map(inline).join("").trim();
        if (text) out.push(`${text}\n`);
        return;
      }
      case "blockquote": {
        const text = node.children.map(inline).join("").trim();
        if (text) out.push(`> ${text}\n`);
        return;
      }
      case "li": {
        const text = node.children
          .filter((c) => !(c.type === "tag" && (c.name === "ul" || c.name === "ol")))
          .map(inline)
          .join("")
          .trim();
        const pad = " ".repeat(Math.max(0, listDepth - 1));
        if (text) out.push(`${pad}${ordered ? `${index}.` : "-"} ${text}`);
        node.children
          .filter((c) => c.type === "tag" && (c.name === "ul" || c.name === "ol"))
          .forEach((c) => walk(c, listDepth + 1));
        return;
      }
      case "ul":
      case "ol": {
        let i = 0;
        for (const child of node.children) {
          if (child.type === "tag" && child.name === "li") {
            i += 1;
            walk(child, listDepth + 1, tag === "ol", i);
          }
        }
        out.push("");
        return;
      }
      case "tr": {
        const cells = $(node)
          .children("td,th")
          .map((_, td) => $(td).text().replace(/\s+/g, " ").trim())
          .get();
        if (cells.length) out.push(`| ${cells.join(" | ")} |`);
        return;
      }
      case "table": {
        out.push("");
        node.children.forEach((c) => walk(c, listDepth));
        out.push("");
        return;
      }
      default:
        node.children.forEach((c) => walk(c, listDepth, ordered, index));
    }
  };

  $.root()
    .children()
    .each((_, el) => walk(el));

  return out
    .join("\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/* --------------------------- Metadata extraction -------------------------- */
interface ExtractedMeta {
  metaTitle: string;
  metaDescription: string;
  canonical: string;
  h1: string;
  lang: string;
  headings: { level: number; text: string }[];
  schemaTypes: string[];
  publishedTime: string;
}

function extractMeta(html: string, url: string): ExtractedMeta {
  const $ = cheerio.load(html);
  const attr = (sel: string, name = "content") => ($(sel).first().attr(name) ?? "").trim();

  const headings: { level: number; text: string }[] = [];
  $("h1,h2,h3,h4").each((_, el) => {
    const level = Number(el.tagName.replace(/\D/g, "")) || 2;
    const text = $(el).text().replace(/\s+/g, " ").trim();
    if (text && text.length < 300) headings.push({ level, text });
  });

  const schemaTypes = new Set<string>();
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const json = JSON.parse($(el).text());
      const collect = (node: unknown): void => {
        if (Array.isArray(node)) return node.forEach(collect);
        if (node && typeof node === "object") {
          const obj = node as Record<string, unknown>;
          const t = obj["@type"];
          if (typeof t === "string") schemaTypes.add(t);
          if (Array.isArray(t)) t.forEach((x) => typeof x === "string" && schemaTypes.add(x));
          if (obj["@graph"]) collect(obj["@graph"]);
        }
      };
      collect(json);
    } catch {
      /* malformed JSON-LD is common, ignore */
    }
  });

  let canonical = ($('link[rel="canonical"]').first().attr("href") ?? "").trim();
  try {
    if (canonical) canonical = new URL(canonical, url).toString();
  } catch {
    canonical = "";
  }

  return {
    metaTitle: ($("title").first().text() || attr('meta[property="og:title"]')).trim(),
    metaDescription:
      attr('meta[name="description"]') || attr('meta[property="og:description"]') || "",
    canonical,
    h1: $("h1").first().text().replace(/\s+/g, " ").trim(),
    lang: ($("html").attr("lang") ?? "").trim(),
    headings: headings.slice(0, 120),
    schemaTypes: [...schemaTypes].slice(0, 25),
    publishedTime:
      attr('meta[property="article:published_time"]') || attr('meta[itemprop="datePublished"]'),
  };
}

function mainContent(html: string, url: string): string {
  // 1) Readability (best main-content isolation)
  try {
    const dom = new JSDOM(html, { url });
    const reader = new Readability(dom.window.document, { charThreshold: 250 });
    const parsed = reader.parse();
    if (parsed?.content) {
      const md = htmlToMarkdown(parsed.content);
      if (md.length > 400) return md;
    }
  } catch {
    /* fall through to the cheerio heuristic */
  }
  // 2) Heuristic fallback
  const $ = cheerio.load(html);
  $("script,style,noscript,nav,header,footer,aside,form,iframe,svg").remove();
  const candidates = [
    "article",
    "main",
    '[role="main"]',
    ".post-content",
    ".entry-content",
    "body",
  ];
  for (const sel of candidates) {
    const node = $(sel).first();
    if (!node.length) continue;
    const md = htmlToMarkdown(node.html() ?? "");
    if (md.length > 400) return md;
  }
  return $("body").text().replace(/\s+/g, " ").trim();
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/* --------------------------------- Fetch --------------------------------- */
async function fetchHtml(
  url: string,
  timeoutMs = 25000,
): Promise<{ html: string; finalUrl: string; status: number }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: ctrl.signal,
      headers: {
        "User-Agent": UA,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9,id;q=0.8",
        "Cache-Control": "no-cache",
      },
    });
    const ct = res.headers.get("content-type") ?? "";
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (ct && !/text\/html|application\/xhtml|text\/plain/i.test(ct)) {
      throw new Error(`Unsupported content-type: ${ct.split(";")[0]}`);
    }
    const buf = await res.arrayBuffer();
    if (buf.byteLength > MAX_BYTES) throw new Error("Page too large");
    const html = new TextDecoder("utf-8", { fatal: false }).decode(buf);
    return { html, finalUrl: res.url || url, status: res.status };
  } finally {
    clearTimeout(timer);
  }
}

/* ------------------------------- Firecrawl -------------------------------- */
async function firecrawl(url: string, key: string): Promise<Partial<ScrapedPage> | null> {
  try {
    const res = await fetch("https://api.firecrawl.dev/v2/scrape", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ url, formats: ["markdown"], onlyMainContent: true, timeout: 30000 }),
      signal: AbortSignal.timeout(60000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: {
        markdown?: string;
        metadata?: Record<string, unknown>;
      };
    };
    const md = json.data?.markdown;
    if (!md) return null;
    const meta = json.data?.metadata ?? {};
    return {
      content: md.slice(0, MAX_CONTENT_CHARS),
      metaTitle: String(meta.title ?? meta.ogTitle ?? ""),
      metaDescription: String(meta.description ?? meta.ogDescription ?? ""),
      lang: String(meta.language ?? ""),
      wordCount: countWords(md),
    };
  } catch {
    return null;
  }
}

/* --------------------------------- Public --------------------------------- */
export async function scrapePage(result: SerpResult, settings: AppSettings): Promise<ScrapedPage> {
  const base: ScrapedPage = {
    rank: result.rank,
    url: result.url,
    domain: result.domain,
    ok: false,
    scrapedAt: new Date().toISOString(),
  };

  let lastError = "";
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const { html, finalUrl, status } = await fetchHtml(result.url, attempt === 1 ? 25000 : 35000);
      const meta = extractMeta(html, finalUrl);
      const content = mainContent(html, finalUrl).slice(0, MAX_CONTENT_CHARS);
      if (content.length < 200) throw new Error("Extracted content too short (likely JS-rendered)");
      return {
        ...base,
        ok: true,
        finalUrl,
        status,
        ...meta,
        content,
        wordCount: countWords(content),
      };
    } catch (err) {
      lastError = (err as Error).message;
      if (attempt === 1) await new Promise((r) => setTimeout(r, 900));
    }
  }

  // Firecrawl rescue for JS-heavy or bot-protected pages.
  if (settings.firecrawlApiKey) {
    const rescued = await firecrawl(result.url, settings.firecrawlApiKey);
    if (rescued?.content) {
      return { ...base, ok: true, ...rescued, scrapedAt: new Date().toISOString() };
    }
  }

  return { ...base, ok: false, error: lastError || "Failed to fetch" };
}

export async function scrapeAll(
  results: SerpResult[],
  settings: AppSettings,
  onProgress?: (done: number, total: number, page: ScrapedPage) => void,
): Promise<ScrapedPage[]> {
  const concurrency = settings.scrapeConcurrency;
  const queue = [...results];
  const pages: ScrapedPage[] = [];
  let done = 0;

  const worker = async (): Promise<void> => {
    for (;;) {
      const item = queue.shift();
      if (!item) return;
      const page = await scrapePage(item, settings);
      pages.push(page);
      done += 1;
      onProgress?.(done, results.length, page);
    }
  };

  await Promise.all(
    Array.from({ length: Math.max(1, Math.min(concurrency, results.length)) }, worker),
  );
  return pages.sort((a, b) => a.rank - b.rank);
}
