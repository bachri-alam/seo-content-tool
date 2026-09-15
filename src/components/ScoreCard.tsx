"use client";

import { useI18n } from "@/i18n/provider";
import { INTERNAL_TYPE_LABELS } from "@/lib/catalog";
import type { ContentFitScore, IntentSummary } from "@/lib/types";

const VERDICT_COLOR: Record<ContentFitScore["verdict"], string> = {
  excellent: "var(--positive)",
  strong: "var(--positive)",
  moderate: "var(--caution)",
  weak: "var(--caution)",
  poor: "var(--critical)",
};

export function ScoreCard({
  score,
  intent,
  contentTypeLabel,
}: {
  score: ContentFitScore;
  intent?: IntentSummary;
  contentTypeLabel: string;
}) {
  const { t } = useI18n();
  const color = VERDICT_COLOR[score.verdict];
  // The score runs from minus 100 to plus 100; the bar maps it onto 0 to 100.
  const barWidth = Math.max(0, Math.min(100, (score.score + 100) / 2));

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="card p-6">
        <h2 className="text-[15px]">{t.score.fitTitle}</h2>
        <p className="display mt-3 text-[44px] leading-none" style={{ color }}>
          {score.score}%
        </p>
        <p className="mt-1 text-[14px] font-medium" style={{ color }}>
          {t.score.verdict[score.verdict]}
        </p>

        <div className="meter mt-4">
          <span style={{ width: `${barWidth}%`, background: color }} />
        </div>
        <div className="mt-1.5 flex justify-between text-[11.5px] text-[var(--ink-faint)]">
          <span>{t.score.minus}</span>
          <span>{t.score.zero}</span>
          <span>{t.score.plus}</span>
        </div>

        <p className="hint mt-4">
          {t.score.summary({
            matched: score.matchedCount,
            evaluated: score.evaluatedCount,
            type: contentTypeLabel,
            added: score.matchedWeight,
            subtracted: score.mismatchedWeight,
          })}
        </p>

        {score.recommendedUserTypeLabel && score.recommendedUserTypeLabel !== contentTypeLabel && (
          <p className="card-sunken mt-4 p-3 text-[13px]">
            {t.score.bestFormat({ type: score.recommendedUserTypeLabel })}
          </p>
        )}
      </section>

      <div className="grid gap-5">
        <section className="card p-6">
          <h2 className="text-[15px]">{t.score.distribution}</h2>
          <ul className="mt-4 grid gap-2.5">
            {score.distribution.map((d) => (
              <li key={d.type} className="flex items-center gap-3">
                <span className="w-[112px] shrink-0 text-[13px] text-[var(--ink-muted)]">
                  {t.catalog.internalType[d.type] ?? INTERNAL_TYPE_LABELS[d.type] ?? d.type}
                </span>
                <span className="meter flex-1">
                  <span style={{ width: `${d.percentage}%` }} />
                </span>
                <span className="w-8 shrink-0 text-right text-[13px] tabular-nums text-[var(--ink-muted)]">
                  {d.count}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {intent && (
          <section className="card grid gap-5 p-6 sm:grid-cols-2">
            <Intent
              title={t.score.searchIntent}
              value={intent.searchIntent.primary}
              confidence={intent.searchIntent.confidence}
              explanation={intent.searchIntent.explanation}
            />
            <Intent
              title={t.score.userIntent}
              value={intent.userIntent.primary}
              confidence={intent.userIntent.confidence}
              explanation={intent.userIntent.explanation}
            />
          </section>
        )}
      </div>
    </div>
  );
}

function Intent({
  title,
  value,
  confidence,
  explanation,
}: {
  title: string;
  value: string;
  confidence: number;
  explanation: string;
}) {
  const { t } = useI18n();
  return (
    <div>
      <h3 className="text-[13px] font-semibold text-[var(--ink-muted)]">{title}</h3>
      <p className="mt-1.5 text-[15px] font-medium leading-snug">{value}</p>
      <div className="meter mt-3">
        <span style={{ width: `${Math.max(0, Math.min(100, confidence))}%` }} />
      </div>
      <p className="hint mt-1.5">{t.score.agreement({ percent: confidence })}</p>
      <p className="hint mt-2">{explanation}</p>
    </div>
  );
}
