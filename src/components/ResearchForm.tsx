"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Chevron } from "@/components/Glyph";
import { Trans } from "@/i18n/Trans";
import { useI18n } from "@/i18n/provider";
import { CONTENT_TYPES, COUNTRIES, DEPTHS, LANGUAGES } from "@/lib/catalog";

export interface ResearchDefaults {
  keyword: string;
  country: string;
  contentType: string;
  language: string;
  depth: string;
  deepMode: boolean;
}

export function ResearchForm({
  signedIn,
  defaults,
}: {
  signedIn: boolean;
  defaults: ResearchDefaults;
}) {
  const router = useRouter();
  const { t } = useI18n();
  const [keyword, setKeyword] = useState(defaults.keyword);
  const [country, setCountry] = useState(defaults.country);
  const [contentType, setContentType] = useState(defaults.contentType);
  const [language, setLanguage] = useState(defaults.language);
  const [depth, setDepth] = useState(defaults.depth);
  const [deepMode, setDeepMode] = useState(defaults.deepMode);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualUrls, setManualUrls] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const selectedType = t.catalog.contentType[contentType];
  const selectedDepth = t.catalog.depth[depth];

  /** Carries what was typed through the sign up so nothing has to be retyped. */
  function toSignUp() {
    const draft = new URLSearchParams({ keyword, country, contentType, language, depth });
    if (deepMode) draft.set("deep", "1");
    router.push(`/signup?next=${encodeURIComponent(`/?${draft.toString()}`)}`);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!signedIn) {
      toSignUp();
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keyword,
          country,
          contentType,
          language,
          depth,
          deepMode,
          manualUrls: manualOpen
            ? manualUrls
                .split(/\s*[\n,]\s*/)
                .map((u) => u.trim())
                .filter(Boolean)
            : [],
        }),
      });
      const data = (await res.json()) as { id?: string; error?: string };
      if (res.status === 401) {
        // The session expired while the tab sat open.
        toSignUp();
        return;
      }
      if (!res.ok || !data.id) throw new Error(data.error ?? "Could not start the job.");
      router.push(`/jobs/${data.id}`);
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-6">
      <div className="card p-6">
        <div className="grid gap-5">
          <div>
            <label className="label" htmlFor="keyword">
              {t.research.keyword}
            </label>
            <input
              id="keyword"
              className="input mt-2"
              placeholder={t.research.keywordPlaceholder}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              maxLength={200}
              autoFocus
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="country">
                {t.research.country}
              </label>
              <select
                id="country"
                className="select mt-2"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {t.catalog.country[c.code] ?? c.label}
                  </option>
                ))}
              </select>
              <p className="hint mt-2">{t.research.countryHint}</p>
            </div>

            <div>
              <label className="label" htmlFor="language">
                {t.research.language}
              </label>
              <select
                id="language"
                className="select mt-2"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {t.catalog.language[l.code] ?? l.label}
                  </option>
                ))}
              </select>
              <p className="hint mt-2">{t.research.languageHint}</p>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="contentType">
              {t.research.contentType}
            </label>
            <select
              id="contentType"
              className="select mt-2"
              value={contentType}
              onChange={(e) => setContentType(e.target.value)}
            >
              {CONTENT_TYPES.map((option) => (
                <option key={option.value} value={option.value}>
                  {t.catalog.contentType[option.value]?.label ?? option.label}
                </option>
              ))}
            </select>
            <p className="hint mt-2">{selectedType?.description}</p>
          </div>

          <div>
            <label className="label" htmlFor="depth">
              {t.research.depth}
            </label>
            <select
              id="depth"
              className="select mt-2"
              value={depth}
              onChange={(e) => setDepth(e.target.value)}
            >
              {DEPTHS.map((d) => (
                <option key={d.value} value={d.value}>
                  {t.catalog.depth[d.value]?.label ?? d.label}
                </option>
              ))}
            </select>
            <p className="hint mt-2">
              {selectedDepth?.description} {t.research.depthHint}
            </p>
          </div>
        </div>
      </div>

      <div className="card">
        <button
          type="button"
          onClick={() => setManualOpen(!manualOpen)}
          aria-expanded={manualOpen}
          className="flex w-full items-center gap-3 px-5 py-4 text-left"
        >
          <span className="text-[var(--ink-muted)]">
            <Chevron open={manualOpen} />
          </span>
          <span className="text-[14px] font-medium">{t.research.manualToggle}</span>
          <span className="hint ml-auto hidden sm:block">{t.research.manualAside}</span>
        </button>

        {manualOpen && (
          <div className="border-t border-[var(--line)] p-5">
            <label className="label" htmlFor="manualUrls">
              {t.research.manualLabel}
            </label>
            <textarea
              id="manualUrls"
              className="textarea mono mt-2 h-[140px]"
              placeholder={"https://example.com/rank-1\nhttps://example.com/rank-2"}
              value={manualUrls}
              onChange={(e) => setManualUrls(e.target.value)}
            />
            <p className="hint mt-2">
              Rank 1 still carries the 20 percent weight and rank 10 carries 2.5 percent, exactly as
              it would with a live search result.
            </p>
          </div>
        )}
      </div>

      {!signedIn && keyword.trim().length > 1 && (
        <p className="hint">{t.research.draftKept}</p>
      )}

      {error && (
        <div className="notice notice-critical">
          <p className="font-medium">{error}</p>
          <p className="mt-2">
            <Trans
              text={t.research.errorHelp}
              slots={{
                settings: (
                  <a className="link" href="/settings">
                    {t.nav.settings}
                  </a>
                ),
              }}
            />
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button className="btn btn-primary" disabled={submitting || keyword.trim().length < 2}>
          {submitting
            ? t.common.starting
            : signedIn
              ? t.research.submit
              : t.research.submitSignedOut}
        </button>
        <label className="flex cursor-pointer items-center gap-2 text-[13.5px] text-[var(--ink-muted)]">
          <input
            type="checkbox"
            checked={deepMode}
            onChange={(e) => setDeepMode(e.target.checked)}
          />
          {t.research.deepMode}
        </label>
      </div>
    </form>
  );
}
