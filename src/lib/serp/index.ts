import * as cheerio from "cheerio";
import { getCountry } from "../catalog";
import { resolveSerpProvider, type AppSettings } from "../settings";
import type { SerpResult } from "../types";

export interface SerpQuery {
  keyword: string;
  country: string;
  language: string;
  limit?: number;
  /** When provided, these URLs are used as the SERP instead of querying a provider. */
  manualUrls?: string[];
}

export interface SerpResponse {
  provider: string;
  results: SerpResult[];
  warnings: string[];
}

export class SerpError extends Error {
  provider: string;
  constructor(provider: string, message: string) {
    super(message);
    this.provider = provider;
    this.name = "SerpError";
  }
}

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

const BLOCKED_HOST_PATTERNS = [/(^|\.)google\./i, /(^|\.)googleusercontent\.com$/i, /^webcache\./i];

function usable(url: string): boolean {
  if (!/^https?:\/\//i.test(url)) return false;
  const host = domainOf(url);
  if (!host) return false;
  return !BLOCKED_HOST_PATTERNS.some((re) => re.test(host));
}

function normalize(
  raw: { title: string; url: string; snippet: string }[],
  limit: number,
): SerpResult[] {
  const seen = new Set<string>();
  const out: SerpResult[] = [];
  for (const item of raw) {
    const url = (item.url || "").trim();
    if (!usable(url)) continue;
    const key = url.replace(/[#?].*$/, "").replace(/\/$/, "");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      rank: out.length + 1,
      title: (item.title || "").trim(),
      url,
      domain: domainOf(url),
      snippet: (item.snippet || "").trim(),
      isOrganic: true,
    });
    if (out.length >= limit) break;
  }
  return out;
}

async function fetchJson(url: string, init: RequestInit, provider: string, timeoutMs = 30000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal });
    const text = await res.text();
    if (!res.ok) {
      throw new SerpError(provider, `HTTP ${res.status}: ${text.slice(0, 300)}`);
    }
    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new SerpError(provider, `Invalid JSON response: ${text.slice(0, 200)}`);
    }
  } catch (err) {
    if (err instanceof SerpError) throw err;
    throw new SerpError(provider, (err as Error).message);
  } finally {
    clearTimeout(timer);
  }
}

/* ------------------------------- serper.dev ------------------------------ */
async function serper(q: SerpQuery, s: AppSettings, limit: number): Promise<SerpResult[]> {
  const country = getCountry(q.country);
  const data = (await fetchJson(
    "https://google.serper.dev/search",
    {
      method: "POST",
      headers: { "X-API-KEY": s.serperApiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        q: q.keyword,
        gl: country.code,
        hl: q.language || country.defaultHl,
        num: 20,
      }),
    },
    "serper",
  )) as { organic?: { title?: string; link?: string; snippet?: string }[] };

  const organic = data.organic ?? [];
  return normalize(
    organic.map((o) => ({ title: o.title ?? "", url: o.link ?? "", snippet: o.snippet ?? "" })),
    limit,
  );
}

/* -------------------------------- SerpApi -------------------------------- */
async function serpapi(q: SerpQuery, s: AppSettings, limit: number): Promise<SerpResult[]> {
  const country = getCountry(q.country);
  const params = new URLSearchParams({
    engine: "google",
    q: q.keyword,
    google_domain: country.googleDomain,
    gl: country.code,
    hl: q.language || country.defaultHl,
    location: country.location,
    num: "20",
    api_key: s.serpApiKey,
  });
  const data = (await fetchJson(
    `https://serpapi.com/search.json?${params.toString()}`,
    { method: "GET" },
    "serpapi",
  )) as {
    error?: string;
    organic_results?: { title?: string; link?: string; snippet?: string }[];
  };
  if (data.error) throw new SerpError("serpapi", data.error);
  return normalize(
    (data.organic_results ?? []).map((o) => ({
      title: o.title ?? "",
      url: o.link ?? "",
      snippet: o.snippet ?? "",
    })),
    limit,
  );
}

/* ------------------------------ DataForSEO ------------------------------- */
async function dataforseo(q: SerpQuery, s: AppSettings, limit: number): Promise<SerpResult[]> {
  const country = getCountry(q.country);
  const auth = Buffer.from(`${s.dataForSeoLogin}:${s.dataForSeoPassword}`).toString("base64");
  const data = (await fetchJson(
    "https://api.dataforseo.com/v3/serp/google/organic/live/advanced",
    {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
      body: JSON.stringify([
        {
          keyword: q.keyword,
          location_name: country.location,
          language_code: q.language || country.defaultHl,
          device: "desktop",
          depth: 20,
        },
      ]),
    },
    "dataforseo",
    60000,
  )) as {
    tasks?: {
      status_message?: string;
      result?: {
        items?: { type?: string; title?: string; url?: string; description?: string }[];
      }[];
    }[];
  };

  const task = data.tasks?.[0];
  const items = task?.result?.[0]?.items ?? [];
  if (!items.length && task?.status_message && !/ok/i.test(task.status_message)) {
    throw new SerpError("dataforseo", task.status_message);
  }
  return normalize(
    items
      .filter((i) => i.type === "organic")
      .map((i) => ({ title: i.title ?? "", url: i.url ?? "", snippet: i.description ?? "" })),
    limit,
  );
}

/* --------------------- DuckDuckGo HTML (no API key) ---------------------- */
function unwrapDdg(href: string): string {
  try {
    if (href.startsWith("//")) href = `https:${href}`;
    const u = new URL(href, "https://duckduckgo.com");
    const target = u.searchParams.get("uddg");
    if (target) return decodeURIComponent(target);
    return href.startsWith("http") ? href : "";
  } catch {
    return "";
  }
}

async function duckduckgo(q: SerpQuery, limit: number): Promise<SerpResult[]> {
  const country = getCountry(q.country);
  const body = new URLSearchParams({ q: q.keyword, kl: country.ddgRegion, kp: "-2" });
  const endpoints = ["https://html.duckduckgo.com/html/", "https://lite.duckduckgo.com/lite/"];
  let lastError = "";

  for (const endpoint of endpoints) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 30000);
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "User-Agent": UA,
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": `${q.language || country.defaultHl},en;q=0.8`,
        },
        body: body.toString(),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!res.ok) {
        lastError = `HTTP ${res.status}`;
        continue;
      }
      const html = await res.text();
      const $ = cheerio.load(html);
      const raw: { title: string; url: string; snippet: string }[] = [];

      // Full HTML layout
      $("div.result").each((_, el) => {
        const node = $(el);
        const cls = node.attr("class") ?? "";
        if (/result--ad|result--sponsored/.test(cls)) return; // skip sponsored
        const a = node.find("a.result__a").first();
        const url = unwrapDdg(a.attr("href") ?? "");
        if (!url) return;
        raw.push({
          title: a.text().trim(),
          url,
          snippet: node.find(".result__snippet").first().text().trim(),
        });
      });

      // Lite layout
      if (!raw.length) {
        $("a.result-link").each((_, el) => {
          const a = $(el);
          const url = unwrapDdg(a.attr("href") ?? "");
          if (!url) return;
          const snippet = a.closest("tr").next("tr").find(".result-snippet").text().trim();
          raw.push({ title: a.text().trim(), url, snippet });
        });
      }

      if (raw.length) return normalize(raw, limit);
      lastError = "No organic results parsed (DuckDuckGo may be rate limiting).";
    } catch (err) {
      lastError = (err as Error).message;
    }
  }
  throw new SerpError("duckduckgo", lastError || "No results");
}

/* ------------------------- Bing HTML (no API key) ------------------------- */
function decodeBingRedirect(href: string): string {
  try {
    const u = new URL(href, "https://www.bing.com");
    if (!/\/ck\/a/.test(u.pathname)) return href;
    let payload = u.searchParams.get("u") ?? "";
    if (payload.startsWith("a1")) payload = payload.slice(2);
    payload = payload.replace(/-/g, "+").replace(/_/g, "/");
    while (payload.length % 4) payload += "=";
    const decoded = Buffer.from(payload, "base64").toString("utf8");
    return /^https?:\/\//i.test(decoded) ? decoded : href;
  } catch {
    return href;
  }
}

async function bing(q: SerpQuery, limit: number): Promise<SerpResult[]> {
  const country = getCountry(q.country);
  const hl = q.language || country.defaultHl;
  const params = new URLSearchParams({
    q: q.keyword,
    cc: country.code.toUpperCase(),
    setlang: hl,
    count: "20",
  });
  const res = await fetch(`https://www.bing.com/search?${params.toString()}`, {
    headers: {
      "User-Agent": UA,
      Accept: "text/html,application/xhtml+xml",
      "Accept-Language": `${hl}-${country.code.toUpperCase()},${hl};q=0.9,en;q=0.8`,
      Referer: "https://www.bing.com/",
    },
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new SerpError("bing", `HTTP ${res.status}`);
  const $ = cheerio.load(await res.text());
  const raw: { title: string; url: string; snippet: string }[] = [];
  $("li.b_algo").each((_, el) => {
    const node = $(el);
    const a = node.find("h2 a").first();
    const url = decodeBingRedirect(a.attr("href") ?? "");
    if (!url) return;
    raw.push({
      title: a.text().trim(),
      url,
      snippet: node.find(".b_caption p, .b_algoSlug, .b_lineclamp2").first().text().trim(),
    });
  });
  if (!raw.length) throw new SerpError("bing", "No organic results parsed");
  return normalize(raw, limit);
}

/* -------------------------- Manual URL list ------------------------------- */
function manual(urls: string[], limit: number): SerpResult[] {
  const results = normalize(
    urls.map((u) => ({ title: "", url: u.trim(), snippet: "" })),
    limit,
  );
  if (!results.length) throw new SerpError("manual", "No valid http(s) URLs were provided.");
  return results;
}

/**
 * Keyless engines degrade hard for bot traffic: they answer a multi-word query
 * with results for its first token only. Reject an obviously degraded SERP
 * rather than scoring garbage.
 */
function looksDegraded(keyword: string, results: SerpResult[]): boolean {
  const tokens = keyword
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length > 3);
  if (tokens.length < 2 || results.length < 3) return false;
  const hits = results.filter((r) => {
    const hay = `${r.title} ${r.snippet} ${r.url}`.toLowerCase();
    return tokens.some((t) => hay.includes(t));
  }).length;
  return hits / results.length < 0.35;
}

/* -------------------------------- Facade --------------------------------- */
export async function searchSerp(q: SerpQuery, s: AppSettings): Promise<SerpResponse> {
  const limit = q.limit ?? 10;
  const warnings: string[] = [];

  if (q.manualUrls?.length) {
    return { provider: "manual", results: manual(q.manualUrls, limit), warnings };
  }

  const chosen = resolveSerpProvider(s);

  const run = async (provider: string): Promise<SerpResult[]> => {
    switch (provider) {
      case "serper":
        if (!s.serperApiKey) throw new SerpError("serper", "Missing Serper.dev API key");
        return serper(q, s, limit);
      case "serpapi":
        if (!s.serpApiKey) throw new SerpError("serpapi", "Missing SerpApi key");
        return serpapi(q, s, limit);
      case "dataforseo":
        if (!s.dataForSeoLogin || !s.dataForSeoPassword)
          throw new SerpError("dataforseo", "Missing DataForSEO credentials");
        return dataforseo(q, s, limit);
      case "bing":
        return bing(q, limit);
      default:
        return duckduckgo(q, limit);
    }
  };

  const keylessChain = ["duckduckgo", "bing"];
  const isKeyless = chosen === "keyless" || keylessChain.includes(chosen);

  if (!isKeyless) {
    const results = await run(chosen);
    if (!results.length) throw new SerpError(chosen, "Provider returned zero organic results");
    return { provider: chosen, results, warnings };
  }

  // Keyless mode: try every free engine, reject degraded SERPs.
  const order =
    chosen === "keyless" ? keylessChain : [chosen, ...keylessChain.filter((p) => p !== chosen)];
  const failures: string[] = [];
  for (const provider of order) {
    try {
      const results = await run(provider);
      if (looksDegraded(q.keyword, results)) {
        failures.push(`${provider}: returned degraded results (bot detection)`);
        continue;
      }
      warnings.push(
        `Keyless mode: results came from ${provider}, not Google. They approximate the SERP for ${getCountry(q.country).label}. Add a Serper.dev or SerpApi key in Settings for true Google data.`,
      );
      return { provider, results, warnings };
    } catch (err) {
      failures.push(`${provider}: ${(err as Error).message}`);
    }
  }

  throw new SerpError(
    "keyless",
    `No SERP provider is configured and every free engine refused this request (${failures.join("; ")}). Add a Serper.dev key in Settings, it takes one paste and has a free tier, or paste the ranking URLs manually on the research form.`,
  );
}
