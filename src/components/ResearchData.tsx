"use client";

import { useEffect, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { useI18n } from "@/i18n/provider";
import type { Job } from "@/lib/types";

const FILE_KEYS = [
  ["bundle.md", "bundle"],
  ["master-prompt.txt", "masterPrompt"],
  ["serp.json", "serp"],
  ["competitors.json", "competitors"],
  ["classifications.json", "classifications"],
  ["analyses.json", "analyses"],
  ["score.json", "score"],
  ["aggregate.json", "aggregate"],
  ["brief.json", "brief"],
  ["outline.json", "outline"],
  ["draft.md", "draft"],
  ["final.md", "final"],
  ["qa.json", "qa"],
] as const;

export function ResearchData({ job }: { job: Job }) {
  const { t } = useI18n();
  const [masterPrompt, setMasterPrompt] = useState("");

  useEffect(() => {
    fetch(`/api/jobs/${job.id}/export?file=master-prompt.txt`)
      .then((r) => (r.ok ? r.text() : ""))
      .then(setMasterPrompt)
      .catch(() => {});
  }, [job.id]);

  return (
    <div className="grid gap-5">
      <h2 className="text-[19px]">{t.researchData.title}</h2>

      {masterPrompt && (
        <section className="card p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-[620px]">
              <h3 className="text-[15px]">{t.researchData.promptTitle}</h3>
              <p className="hint mt-1.5">{t.researchData.promptNote}</p>
            </div>
            <CopyButton
              text={masterPrompt}
              label={t.researchData.copyPrompt}
              className="btn btn-secondary btn-sm"
            />
          </div>
          <pre className="card-sunken mono mt-4 max-h-[260px] overflow-auto whitespace-pre-wrap break-words p-4 text-[var(--ink-muted)]">
            {masterPrompt.slice(0, 6000)}
            {masterPrompt.length > 6000 ? `\n\n${t.researchData.previewCut}` : ""}
          </pre>
        </section>
      )}

      <section className="card divide-rows">
        {FILE_KEYS.map(([file, key]) => {
          const entry = t.researchData.files[key];
          return (
            <a
              key={file}
              href={`/api/jobs/${job.id}/export?file=${file}`}
              className="flex items-center gap-4 px-5 py-3 hover:bg-[var(--surface)]"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[14px]">{entry.label}</span>
                {entry.note && (
                  <span className="block text-[12.5px] text-[var(--ink-faint)]">{entry.note}</span>
                )}
              </span>
              <code className="mono hidden text-[var(--ink-faint)] sm:block">{file}</code>
              <span className="text-[13px] text-[var(--ink-muted)]">{t.common.download}</span>
            </a>
          );
        })}
      </section>
    </div>
  );
}
