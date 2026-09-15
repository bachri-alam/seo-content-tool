"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/provider";
import { DEPTHS } from "@/lib/catalog";
import type { Job } from "@/lib/types";

type Stage = "aggregate" | "brief" | "outline" | "draft" | "qa";

const NEXT_DEPTH: Record<Stage, string> = {
  aggregate: "brief",
  brief: "brief",
  outline: "outline",
  draft: "draft",
  qa: "full",
};

const REDO_ORDER: Stage[] = ["aggregate", "brief", "outline", "draft", "qa"];

export function nextStageOf(job: Job): Stage | null {
  if (!job.brief) return "brief";
  if (!job.outline) return "outline";
  if (!job.draft) return "draft";
  if (!job.qa || !job.finalContent) return "qa";
  return null;
}

export function ContinuePanel({
  job,
  onRun,
  busy,
}: {
  job: Job;
  onRun: (options: { depth?: string; restartFrom?: Stage }) => void;
  busy: boolean;
}) {
  const { t } = useI18n();
  const next = nextStageOf(job);
  const [target, setTarget] = useState(next ? NEXT_DEPTH[next] : "full");
  const [redoFrom, setRedoFrom] = useState<Stage>(next ?? "draft");
  const [redoOpen, setRedoOpen] = useState(false);

  const kept = [
    job.brief && t.job.tabs.brief,
    job.outline && t.job.tabs.outline,
    job.draft && t.editor.draftTitle,
    job.finalContent && t.editor.finalTitle,
  ].filter(Boolean) as string[];

  const availableRedo = REDO_ORDER.filter((stage) => {
    if (stage === "qa") return Boolean(job.draft);
    if (stage === "draft") return Boolean(job.outline);
    if (stage === "outline") return Boolean(job.brief);
    return true;
  });

  return (
    <section className="card mt-5 p-6">
      <h2 className="text-[15px]">{next ? t.continuePanel.carryOn : t.continuePanel.rework}</h2>

      {kept.length > 0 && (
        <p className="hint mt-2">{t.continuePanel.kept({ list: kept.join(", ") })}</p>
      )}

      {next ? (
        <>
          <div className="mt-5 grid gap-4 sm:grid-cols-[minmax(0,320px)_auto] sm:items-end">
            <div>
              <label className="label" htmlFor="continue-depth">
                {t.continuePanel.runUpTo}
              </label>
              <select
                id="continue-depth"
                className="select mt-2"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              >
                {DEPTHS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {t.catalog.depth[d.value]?.label ?? d.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              className="btn btn-primary"
              disabled={busy || !job.aiEnabled}
              onClick={() => onRun({ depth: target })}
            >
              {busy ? t.common.starting : t.continuePanel.action[next]}
            </button>
          </div>
          <p className="hint mt-3">
            {t.continuePanel.nextProduces({ what: t.continuePanel.produces[next] })}
          </p>
        </>
      ) : (
        <p className="hint mt-2">{t.continuePanel.allDone}</p>
      )}

      {!job.aiEnabled && (
        <p className="notice notice-caution mt-4">
          {t.continuePanel.noAi}
        </p>
      )}

      <div className="mt-5 border-t border-[var(--line)] pt-4">
        <button
          type="button"
          className="btn btn-quiet btn-sm"
          onClick={() => setRedoOpen(!redoOpen)}
          aria-expanded={redoOpen}
        >
          {redoOpen ? t.continuePanel.hideRewrite : t.continuePanel.showRewrite}
        </button>

        {redoOpen && (
          <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,340px)_auto] sm:items-end">
            <div>
              <label className="label" htmlFor="redo-from">
                {t.continuePanel.rewrite}
              </label>
              <select
                id="redo-from"
                className="select mt-2"
                value={redoFrom}
                onChange={(e) => setRedoFrom(e.target.value as Stage)}
              >
                {availableRedo.map((stage) => (
                  <option key={stage} value={stage}>
                    {t.continuePanel.redo[stage]}
                  </option>
                ))}
              </select>
            </div>
            <button
              className="btn btn-secondary"
              disabled={busy || !job.aiEnabled}
              onClick={() => onRun({ restartFrom: redoFrom })}
            >
              {busy ? t.common.starting : t.continuePanel.rewriteIt}
            </button>
            <p className="hint sm:col-span-2">{t.continuePanel.rewriteNote}</p>
          </div>
        )}
      </div>
    </section>
  );
}
