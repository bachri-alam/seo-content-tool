"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/provider";

interface Status {
  aiProvider: "anthropic" | "openai";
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
    provider: string;
    active: string;
    serper: { configured: boolean; masked: string };
    serpapi: { configured: boolean; masked: string };
    dataforseo: { configured: boolean; masked: string };
  };
  scraper: { firecrawl: { configured: boolean; masked: string }; concurrency: number };
}

const CLAUDE_MODELS = [
  { value: "claude-opus-5", label: "Claude Opus 5, highest quality" },
  { value: "claude-sonnet-5", label: "Claude Sonnet 5, balanced (recommended)" },
  { value: "claude-haiku-4-5-20251001", label: "Claude Haiku 4.5, fastest & cheapest" },
];

/** One-click setups for the endpoints people actually use. */
const PRESETS: Record<string, { label: string; baseUrl: string; fast: string; smart: string }> = {
  nvidia: {
    label: "NVIDIA NIM",
    baseUrl: "https://integrate.api.nvidia.com/v1",
    fast: "nvidia/nemotron-3.5-lightning-30b-a3b",
    smart: "nvidia/nemotron-3-super-120b-a12b",
  },
  groq: {
    label: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    fast: "llama-3.3-70b-versatile",
    smart: "llama-3.3-70b-versatile",
  },
  openrouter: {
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    fast: "google/gemini-2.0-flash-001",
    smart: "anthropic/claude-sonnet-4.5",
  },
  together: {
    label: "Together AI",
    baseUrl: "https://api.together.xyz/v1",
    fast: "meta-llama/Llama-3.3-70B-Instruct-Turbo",
    smart: "deepseek-ai/DeepSeek-V3",
  },
  custom: { label: "", baseUrl: "", fast: "", smart: "" },
};

export function SettingsForm() {
  const { t } = useI18n();
  const [status, setStatus] = useState<Status | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    provider?: string;
    model?: string;
    error?: string;
  } | null>(null);
  const [preset, setPreset] = useState("nvidia");

  const [form, setForm] = useState({
    aiProvider: "anthropic",
    anthropicApiKey: "",
    anthropicWorkspaceId: "",
    modelFast: "claude-haiku-4-5-20251001",
    modelSmart: "claude-sonnet-5",
    openaiLabel: "NVIDIA NIM",
    openaiBaseUrl: "https://integrate.api.nvidia.com/v1",
    openaiApiKey: "",
    openaiModelFast: "nvidia/nemotron-3.5-lightning-30b-a3b",
    openaiModelSmart: "moonshotai/kimi-k3",
    openaiConcurrency: 1,
    serperApiKey: "",
    serpApiKey: "",
    dataForSeoLogin: "",
    dataForSeoPassword: "",
    firecrawlApiKey: "",
    serpProvider: "auto",
    scrapeConcurrency: 5,
  });

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((s: Status) => {
        setStatus(s);
        setForm((f) => ({
          ...f,
          aiProvider: s.aiProvider,
          anthropicWorkspaceId: s.ai.workspaceId ?? "",
          modelFast: s.ai.modelFast,
          modelSmart: s.ai.modelSmart,
          openaiLabel: s.openai.label,
          openaiBaseUrl: s.openai.baseUrl,
          openaiModelFast: s.openai.modelFast,
          openaiModelSmart: s.openai.modelSmart,
          openaiConcurrency: s.openai.concurrency,
          serpProvider: s.serp.provider,
          scrapeConcurrency: s.scraper.concurrency,
        }));
        const match = Object.entries(PRESETS).find(([, p]) => p.baseUrl === s.openai.baseUrl);
        setPreset(match ? match[0] : "custom");
      })
      .catch(() => {});
  }, []);

  function applyPreset(key: string) {
    setPreset(key);
    const p = PRESETS[key];
    if (!p || key === "custom") return;
    setForm((f) => ({
      ...f,
      openaiLabel: p.label,
      openaiBaseUrl: p.baseUrl,
      openaiModelFast: p.fast,
      openaiModelSmart: p.smart,
    }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    const payload: Record<string, string | number> = {
      aiProvider: form.aiProvider,
      anthropicWorkspaceId: form.anthropicWorkspaceId.trim(),
      modelFast: form.modelFast,
      modelSmart: form.modelSmart,
      openaiLabel: form.openaiLabel.trim(),
      openaiBaseUrl: form.openaiBaseUrl.trim(),
      openaiModelFast: form.openaiModelFast.trim(),
      openaiModelSmart: form.openaiModelSmart.trim(),
      openaiConcurrency: form.openaiConcurrency,
      serpProvider: form.serpProvider,
      scrapeConcurrency: form.scrapeConcurrency,
    };
    // Blank secret fields mean "keep what is stored", so omit them from the patch.
    for (const key of [
      "anthropicApiKey",
      "openaiApiKey",
      "serperApiKey",
      "serpApiKey",
      "dataForSeoLogin",
      "dataForSeoPassword",
      "firecrawlApiKey",
    ] as const) {
      if (form[key].trim()) payload[key] = form[key].trim();
    }

    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setStatus((await res.json()) as Status);
    setForm((f) => ({
      ...f,
      anthropicApiKey: "",
      openaiApiKey: "",
      serperApiKey: "",
      serpApiKey: "",
      dataForSeoLogin: "",
      dataForSeoPassword: "",
      firecrawlApiKey: "",
    }));
    setSaving(false);
    setSaved(true);
    setTestResult(null);
    setTimeout(() => setSaved(false), 2500);
  }

  async function testConnection() {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/settings/test", { method: "POST" });
      setTestResult(
        (await res.json()) as { ok: boolean; provider?: string; model?: string; error?: string },
      );
    } catch (err) {
      setTestResult({ ok: false, error: (err as Error).message });
    }
    setTesting(false);
  }

  const set =
    (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  const usingOpenAi = form.aiProvider === "openai";

  return (
    <form onSubmit={save} className="grid gap-5">
      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[15px]">{t.settingsForm.aiTitle}</h2>
          {status && (
            <StatusPill
              ok={usingOpenAi ? status.openai.configured : status.ai.configured}
              masked={usingOpenAi ? status.openai.masked : status.ai.masked}
            />
          )}
        </div>
        <p className="hint mt-1.5 text-[var(--ink-muted)]">
          Powers classification, competitor analysis, the brief, the outline, the draft and the QA
          pass. Everything else in the tool works without it.
        </p>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {(
            [
              {
                id: "anthropic",
                title: t.settingsForm.anthropicOption,
                note: t.settingsForm.anthropicNote,
              },
              {
                id: "openai",
                title: t.settingsForm.openaiOption,
                note: t.settingsForm.openaiNote,
              },
            ] as const
          ).map((option) => {
            const active = form.aiProvider === option.id;
            return (
              <button
                type="button"
                key={option.id}
                onClick={() => setForm((f) => ({ ...f, aiProvider: option.id }))}
                className={`rounded-[var(--radius-sm)] border p-4 text-left ${
                  active
                    ? "border-[var(--ink)] bg-[var(--surface-sunken)]"
                    : "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink-faint)]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`h-3.5 w-3.5 shrink-0 rounded-full border-2 ${
                      active ? "border-[var(--ink)] bg-[var(--ink)]" : "border-[var(--line-strong)]"
                    }`}
                  />
                  <span className="text-[14px] font-semibold">{option.title}</span>
                </div>
                <p className="hint mt-1.5 text-[var(--ink-muted)]">{option.note}</p>
              </button>
            );
          })}
        </div>

        {!usingOpenAi && (
          <div className="mt-5 grid gap-4 border-t border-[var(--line)] pt-5">
            <div>
              <label className="label">{t.settingsForm.anthropicKey}</label>
              <input
                className="input mt-2 mono"
                type="password"
                placeholder={
                  status?.ai.configured
                    ? `Stored: ${status.ai.masked}, paste a new key to replace`
                    : "sk-ant-..."
                }
                value={form.anthropicApiKey}
                onChange={set("anthropicApiKey")}
                autoComplete="off"
              />
              <p className="hint mt-2 text-[var(--ink-faint)]">
                Get one at{" "}
                <a
                  className="link"
                  href="https://console.anthropic.com/settings/keys"
                  target="_blank"
                  rel="noreferrer"
                >
                  console.anthropic.com
                </a>
              </p>
            </div>

            <div>
              <label className="label">Workspace ID, only for identity-linked keys</label>
              <input
                className="input mt-2 mono"
                type="text"
                placeholder="wrkspc_… (leave empty for a normal workspace-scoped key)"
                value={form.anthropicWorkspaceId}
                onChange={set("anthropicWorkspaceId")}
                autoComplete="off"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">{t.settingsForm.strategyModel}</label>
                <select
                  className="select mt-2"
                  value={form.modelSmart}
                  onChange={set("modelSmart")}
                >
                  {CLAUDE_MODELS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">{t.settingsForm.fastModel}</label>
                <select className="select mt-2" value={form.modelFast} onChange={set("modelFast")}>
                  {CLAUDE_MODELS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {usingOpenAi && (
          <div className="mt-5 grid gap-4 border-t border-[var(--line)] pt-5">
            <div>
              <label className="label">{t.settingsForm.preset}</label>
              <select
                className="select mt-2"
                value={preset}
                onChange={(e) => applyPreset(e.target.value)}
              >
                {Object.entries(PRESETS).map(([key, p]) => (
                  <option key={key} value={key}>
                    {p.label || t.settingsForm.presets.customLabel}
                  </option>
                ))}
              </select>
              <p className="hint mt-2 text-[var(--ink-faint)]">
                {t.settingsForm.presets[preset as keyof typeof t.settingsForm.presets] ?? ""}
              </p>
            </div>

            <div>
              <label className="label">{t.settingsForm.apiKey}</label>
              <input
                className="input mt-2 mono"
                type="password"
                placeholder={
                  status?.openai.configured
                    ? `Stored: ${status.openai.masked}, paste a new key to replace`
                    : "nvapi-… / gsk_… / sk-or-…"
                }
                value={form.openaiApiKey}
                onChange={set("openaiApiKey")}
                autoComplete="off"
              />
            </div>

            <div>
              <label className="label">{t.settingsForm.baseUrl}</label>
              <input
                className="input mt-2 mono"
                type="text"
                placeholder="https://integrate.api.nvidia.com/v1"
                value={form.openaiBaseUrl}
                onChange={set("openaiBaseUrl")}
                autoComplete="off"
              />
              <p className="hint mt-2 text-[var(--ink-faint)]">
                Must end in <code>/v1</code>, the tool appends <code>/chat/completions</code>.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Strategy model, brief, outline, writing</label>
                <input
                  className="input mt-2 mono"
                  type="text"
                  value={form.openaiModelSmart}
                  onChange={set("openaiModelSmart")}
                  autoComplete="off"
                />
              </div>
              <div>
                <label className="label">Fast model, classification, page analysis</label>
                <input
                  className="input mt-2 mono"
                  type="text"
                  value={form.openaiModelFast}
                  onChange={set("openaiModelFast")}
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
              <div>
                <label className="label">{t.settingsForm.concurrency}</label>
                <input
                  className="input mt-2"
                  type="number"
                  min={1}
                  max={8}
                  value={form.openaiConcurrency}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, openaiConcurrency: Number(e.target.value) || 1 }))
                  }
                />
              </div>
              <p className="hint self-end pb-2.5 text-[var(--ink-faint)]">
                Free tiers normally allow a single request at a time and answer 429 to anything
                else. Leave this at 1 unless you know your plan allows more, requests are queued,
                never dropped.
              </p>
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-5">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={testConnection}
            disabled={testing}
          >
            {testing ? t.settingsForm.testing : t.settingsForm.testConnection}
          </button>
          <span className="text-[12px] text-[var(--ink-faint)]">
            Save first, then test. A queued free tier can take a couple of minutes to answer.
          </span>
        </div>

        {testResult && (
          <div
            className="notice mt-3"
            style={
              testResult.ok
                ? {
                    borderColor: "#bfe0cd",
                    background: "var(--positive-soft)",
                    color: "var(--positive)",
                  }
                : {
                    borderColor: "#eec5c1",
                    background: "var(--critical-soft)",
                    color: "var(--critical)",
                  }
            }
          >
            {testResult.ok
              ? `Connected to ${testResult.provider}. ${testResult.model} responded, content generation is ready.`
              : testResult.error}
          </div>
        )}
      </section>

      <section className="card p-6">
        <h2 className="text-[15px]">{t.settingsForm.serpTitle}</h2>
        <p className="hint mt-1.5 text-[var(--ink-muted)]">
          Without a key the tool falls back to keyless engines, which are usually blocked or
          degraded. For country-accurate Google results add one of these, Serper.dev is the cheapest
          to start with.
        </p>

        <div className="mt-4 grid gap-4">
          <div>
            <label className="label">{t.settingsForm.activeProvider}</label>
            <select
              className="select mt-2"
              value={form.serpProvider}
              onChange={set("serpProvider")}
            >
              <option value="auto">{t.settingsForm.autoProvider}</option>
              <option value="serper">Serper.dev</option>
              <option value="serpapi">SerpApi</option>
              <option value="dataforseo">DataForSEO</option>
              <option value="duckduckgo">DuckDuckGo ({t.settingsForm.noKeyNeeded})</option>
              <option value="bing">Bing ({t.settingsForm.noKeyNeeded})</option>
            </select>
            {status && (
              <p className="hint mt-2 text-[var(--ink-faint)]">
                Currently resolving to:{" "}
                <strong className="text-[var(--ink-muted)]">
                  {status.serp.active === "keyless"
                    ? "no provider key, free engines only (often blocked)"
                    : status.serp.active}
                </strong>
              </p>
            )}
          </div>

          <KeyRow
            label={t.settingsForm.serperKey}
            hint="google.serper.dev"
            value={form.serperApiKey}
            onChange={set("serperApiKey")}
            status={status?.serp.serper}
          />
          <KeyRow
            label={t.settingsForm.serpApiKey}
            hint="serpapi.com"
            value={form.serpApiKey}
            onChange={set("serpApiKey")}
            status={status?.serp.serpapi}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <KeyRow
              label={t.settingsForm.dataForSeoLogin}
              hint={t.settingsForm.dataForSeoLoginHint}
              value={form.dataForSeoLogin}
              onChange={set("dataForSeoLogin")}
              status={status?.serp.dataforseo}
              type="text"
            />
            <KeyRow
              label={t.settingsForm.dataForSeoPassword}
              hint="API password"
              value={form.dataForSeoPassword}
              onChange={set("dataForSeoPassword")}
            />
          </div>
        </div>
      </section>

      <section className="card p-6">
        <h2 className="text-[15px]">{t.settingsForm.scrapingTitle}</h2>
        <p className="hint mt-1.5 text-[var(--ink-muted)]">
          Pages are fetched and extracted locally at no cost. A Firecrawl key is optional, it only
          rescues pages that block the local scraper or render purely in JavaScript.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_180px]">
          <KeyRow
            label={t.settingsForm.firecrawlKey}
            hint="firecrawl.dev"
            value={form.firecrawlApiKey}
            onChange={set("firecrawlApiKey")}
            status={status?.scraper.firecrawl}
          />
          <div>
            <label className="label">{t.settingsForm.scrapeConcurrency}</label>
            <input
              className="input mt-2"
              type="number"
              min={1}
              max={10}
              value={form.scrapeConcurrency}
              onChange={(e) =>
                setForm((f) => ({ ...f, scrapeConcurrency: Number(e.target.value) || 5 }))
              }
            />
          </div>
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button className="btn btn-primary" disabled={saving}>
          {saving ? t.common.saving : t.settingsForm.saveSettings}
        </button>
        {saved && (
          <span className="text-[13px]" style={{ color: "var(--positive)" }}>
            {t.settingsForm.saved}
          </span>
        )}
      </div>
    </form>
  );
}

function StatusPill({ ok, masked }: { ok: boolean; masked: string }) {
  return (
    <span className="pill shrink-0">
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ background: ok ? "var(--positive)" : "var(--caution)" }}
      />
      {ok ? masked : "not set"}
    </span>
  );
}

function KeyRow({
  label,
  hint,
  value,
  onChange,
  status,
  type = "password",
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  status?: { configured: boolean; masked: string };
  type?: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label className="label">{label}</label>
        {status && <StatusPill ok={status.configured} masked={status.masked} />}
      </div>
      <input
        className="input mt-2 mono"
        type={type}
        placeholder={status?.configured ? "Stored, paste a new value to replace" : hint}
        value={value}
        onChange={onChange}
        autoComplete="off"
      />
    </div>
  );
}
