import { query } from "./db";
import { decryptSecret, encryptSecret } from "./crypto";

export type AiProviderId = "anthropic" | "openai";

export interface AppSettings {
  /** Which AI backend runs the pipeline. */
  aiProvider: AiProviderId;
  anthropicApiKey: string;
  /** Required only for identity-linked Anthropic keys, which act inside one workspace. */
  anthropicWorkspaceId: string;
  modelFast: string;
  modelSmart: string;
  /** Any OpenAI-compatible endpoint (NVIDIA NIM, Groq, Together, OpenRouter, Ollama). */
  openaiLabel: string;
  openaiBaseUrl: string;
  openaiApiKey: string;
  openaiModelFast: string;
  openaiModelSmart: string;
  /** Free tiers usually allow one in-flight request; higher values risk 429s. */
  openaiConcurrency: number;
  openaiTimeoutMs: number;
  serpProvider: "auto" | "serper" | "serpapi" | "dataforseo" | "duckduckgo" | "bing";
  serperApiKey: string;
  serpApiKey: string;
  dataForSeoLogin: string;
  dataForSeoPassword: string;
  firecrawlApiKey: string;
  scrapeConcurrency: number;
}

/** The fields that are encrypted before they are stored. */
const SECRET_FIELDS = [
  "anthropicApiKey",
  "openaiApiKey",
  "serperApiKey",
  "serpApiKey",
  "dataForSeoLogin",
  "dataForSeoPassword",
  "firecrawlApiKey",
] as const;

type SecretField = (typeof SECRET_FIELDS)[number];

export const DEFAULT_SETTINGS: AppSettings = {
  aiProvider: "openai",
  anthropicApiKey: "",
  anthropicWorkspaceId: "",
  modelFast: "claude-haiku-4-5-20251001",
  modelSmart: "claude-sonnet-5",
  openaiLabel: "NVIDIA NIM",
  openaiBaseUrl: "https://integrate.api.nvidia.com/v1",
  openaiApiKey: "",
  openaiModelFast: "nvidia/nemotron-3.5-lightning-30b-a3b",
  openaiModelSmart: "nvidia/nemotron-3-super-120b-a12b",
  openaiConcurrency: 1,
  openaiTimeoutMs: 600000,
  serpProvider: "auto",
  serperApiKey: "",
  serpApiKey: "",
  dataForSeoLogin: "",
  dataForSeoPassword: "",
  firecrawlApiKey: "",
  scrapeConcurrency: 5,
};

/**
 * Settings are cached per account for a couple of seconds so one page render
 * does not decrypt the same row repeatedly.
 *
 * The key is the account id. A cache shared across accounts would hand one
 * person's API keys to the next request that arrived inside the window, which
 * is the single worst thing this file could do.
 */
const cache = new Map<string, { value: AppSettings; readAt: number }>();
const CACHE_MS = 2000;
const CACHE_LIMIT = 500;

function clamp(settings: AppSettings): AppSettings {
  if (!settings.scrapeConcurrency || settings.scrapeConcurrency < 1) settings.scrapeConcurrency = 5;
  if (!settings.openaiConcurrency || settings.openaiConcurrency < 1) settings.openaiConcurrency = 1;
  if (!settings.openaiTimeoutMs || settings.openaiTimeoutMs < 30000)
    settings.openaiTimeoutMs = 600000;
  return settings;
}

interface SettingsRow {
  config: string;
  secrets: string | null;
}

export async function getSettings(userId: string, force = false): Promise<AppSettings> {
  const cached = cache.get(userId);
  if (!force && cached && Date.now() - cached.readAt < CACHE_MS) return cached.value;

  const { rows } = await query<SettingsRow>(
    "select config, secrets from user_settings where user_id = $1",
    [userId],
  );

  const merged: AppSettings = { ...DEFAULT_SETTINGS };

  if (rows.length) {
    try {
      Object.assign(merged, JSON.parse(rows[0].config || "{}"));
    } catch {
      // A malformed row falls back to defaults rather than breaking the page.
    }
    if (rows[0].secrets) {
      try {
        Object.assign(merged, JSON.parse(decryptSecret(userId, rows[0].secrets)));
      } catch {
        // A secret that cannot be decrypted is treated as absent, so the person
        // is asked for their key again instead of seeing an unexplained failure.
      }
    }
  }

  clamp(merged);
  if (cache.size > CACHE_LIMIT) cache.clear();
  cache.set(userId, { value: merged, readAt: Date.now() });
  return merged;
}

export async function saveSettings(
  userId: string,
  patch: Partial<AppSettings>,
): Promise<AppSettings> {
  const current = await getSettings(userId, true);
  const next = clamp({ ...current, ...patch });

  const secrets: Partial<Record<SecretField, string>> = {};
  const config: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(next)) {
    if ((SECRET_FIELDS as readonly string[]).includes(key)) {
      if (value) secrets[key as SecretField] = value as string;
    } else {
      config[key] = value;
    }
  }

  await query(
    `insert into user_settings (user_id, config, secrets, updated_at)
     values ($1,$2,$3, now())
     on conflict (user_id) do update set
       config = excluded.config, secrets = excluded.secrets, updated_at = now()`,
    [
      userId,
      JSON.stringify(config),
      Object.keys(secrets).length ? encryptSecret(userId, JSON.stringify(secrets)) : null,
    ],
  );

  cache.delete(userId);
  return getSettings(userId, true);
}

export function aiIsConfigured(s: AppSettings): boolean {
  return s.aiProvider === "openai"
    ? Boolean(s.openaiApiKey && s.openaiBaseUrl && s.openaiModelSmart)
    : Boolean(s.anthropicApiKey);
}

export function resolveSerpProvider(s: AppSettings): string {
  if (s.serpProvider !== "auto") return s.serpProvider;
  if (s.serperApiKey) return "serper";
  if (s.serpApiKey) return "serpapi";
  if (s.dataForSeoLogin && s.dataForSeoPassword) return "dataforseo";
  return "keyless";
}

function mask(value: string): string {
  if (!value) return "";
  if (value.length <= 8) return "****";
  return `${value.slice(0, 4)}${"*".repeat(Math.min(20, value.length - 8))}${value.slice(-4)}`;
}

export interface SettingsStatus {
  aiProvider: AiProviderId;
  ai: {
    configured: boolean;
    masked: string;
    modelFast: string;
    modelSmart: string;
    workspaceId: string;
  };
  openai: {
    configured: boolean;
    masked: string;
    label: string;
    baseUrl: string;
    modelFast: string;
    modelSmart: string;
    concurrency: number;
  };
  serp: {
    provider: AppSettings["serpProvider"];
    active: string;
    serper: { configured: boolean; masked: string };
    serpapi: { configured: boolean; masked: string };
    dataforseo: { configured: boolean; masked: string };
  };
  scraper: { firecrawl: { configured: boolean; masked: string }; concurrency: number };
}

/** The browser safe view. Never carries a full key. */
export async function getSettingsStatus(userId: string): Promise<SettingsStatus> {
  const s = await getSettings(userId);
  return {
    aiProvider: s.aiProvider,
    ai: {
      configured: Boolean(s.anthropicApiKey),
      masked: mask(s.anthropicApiKey),
      modelFast: s.modelFast,
      modelSmart: s.modelSmart,
      workspaceId: s.anthropicWorkspaceId,
    },
    openai: {
      configured: Boolean(s.openaiApiKey && s.openaiBaseUrl),
      masked: mask(s.openaiApiKey),
      label: s.openaiLabel,
      baseUrl: s.openaiBaseUrl,
      modelFast: s.openaiModelFast,
      modelSmart: s.openaiModelSmart,
      concurrency: s.openaiConcurrency,
    },
    serp: {
      provider: s.serpProvider,
      active: resolveSerpProvider(s),
      serper: { configured: Boolean(s.serperApiKey), masked: mask(s.serperApiKey) },
      serpapi: { configured: Boolean(s.serpApiKey), masked: mask(s.serpApiKey) },
      dataforseo: {
        configured: Boolean(s.dataForSeoLogin && s.dataForSeoPassword),
        masked: mask(s.dataForSeoLogin),
      },
    },
    scraper: {
      firecrawl: { configured: Boolean(s.firecrawlApiKey), masked: mask(s.firecrawlApiKey) },
      concurrency: s.scrapeConcurrency,
    },
  };
}

export function clearSettingsCacheForTests(): void {
  cache.clear();
}
