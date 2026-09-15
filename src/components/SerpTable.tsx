"use client";

import { useState } from "react";
import { Chevron } from "@/components/Glyph";
import { useI18n } from "@/i18n/provider";
import { INTERNAL_TYPE_LABELS } from "@/lib/catalog";
import type { ContentFitScore, ScrapedPage, SerpResult } from "@/lib/types";

export function SerpTable({
  serp,
  score,
  pages,
}: {
  serp: SerpResult[];
  score?: ContentFitScore;
  pages?: ScrapedPage[];
}) {
  const { t, fmt } = useI18n();
  const [open, setOpen] = useState<number | null>(null);
  const lineByRank = new Map((score?.lines ?? []).map((l) => [l.rank, l]));
  const pageByRank = new Map((pages ?? []).map((p) => [p.rank, p]));

  return (
    <section className="card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-4">
        <h2 className="text-[15px]">{t.serp.title}</h2>
        <span className="hint">{t.serp.noAds}</span>
      </div>

      <div className="divide-rows">
        {serp.map((r) => {
          const line = lineByRank.get(r.rank);
          const page = pageByRank.get(r.rank);
          const expanded = open === r.rank;
          return (
            <div key={r.rank}>
              <button
                onClick={() => setOpen(expanded ? null : r.rank)}
                aria-expanded={expanded}
                className="flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-[var(--surface)]"
              >
                <span className="w-5 shrink-0 text-[13px] tabular-nums text-[var(--ink-faint)]">
                  {r.rank}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px]">{r.title || r.url}</span>
                  <span className="block truncate text-[12.5px] text-[var(--ink-faint)]">
                    {r.domain}
                  </span>
                </span>
                {line && (
                  <span className="hidden w-[110px] shrink-0 text-[13px] text-[var(--ink-muted)] sm:block">
                    {t.catalog.internalType[line.detectedType] ??
                      INTERNAL_TYPE_LABELS[line.detectedType] ??
                      line.detectedType}
                  </span>
                )}
                {line && (
                  <span
                    className="w-[72px] shrink-0 text-right text-[13px] font-medium tabular-nums"
                    style={{ color: line.match ? "var(--positive)" : "var(--critical)" }}
                  >
                    {line.delta > 0 ? "+" : ""}
                    {line.delta}%
                  </span>
                )}
                <span className="shrink-0 text-[var(--ink-faint)]">
                  <Chevron open={expanded} />
                </span>
              </button>

              {expanded && (
                <div className="grid gap-3 bg-[var(--surface)] px-5 py-4 text-[13px]">
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link break-all"
                  >
                    {r.url}
                  </a>
                  {r.snippet && <p className="text-[var(--ink-muted)]">{r.snippet}</p>}
                  {line && (
                    <p className="text-[var(--ink-muted)]">
                      <span className="font-medium text-[var(--ink)]">{t.serp.whyType}</span>
                      {line.reason}
                      {line.confidence
                        ? t.serp.confidence({ percent: Math.round(line.confidence * 100) })
                        : ""}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <span className="pill">
                      {page?.ok
                        ? t.serp.wordsRead({ count: fmt.n(page.wordCount ?? 0) })
                        : page?.error
                          ? t.serp.notReadableBecause({ error: page.error })
                          : t.serp.notReadable}
                    </span>
                    {page?.schemaTypes?.length ? (
                      <span className="pill">
                        Schema: {page.schemaTypes.slice(0, 4).join(", ")}
                      </span>
                    ) : null}
                  </div>
                  {page?.metaTitle && (
                    <p className="text-[var(--ink-muted)]">
                      <span className="font-medium text-[var(--ink)]">{t.serp.metaTitle}</span>
                      {page.metaTitle}
                    </p>
                  )}
                  {page?.metaDescription && (
                    <p className="text-[var(--ink-muted)]">
                      <span className="font-medium text-[var(--ink)]">
                        {t.serp.metaDescription}
                      </span>
                      {page.metaDescription}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
