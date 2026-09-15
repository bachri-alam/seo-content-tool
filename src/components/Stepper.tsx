"use client";

import { useI18n } from "@/i18n/provider";
import type { JobStep } from "@/lib/types";

// The colour stays here; the wording comes from the dictionary.
const COLOR: Record<JobStep["status"], string> = {
  done: "var(--positive)",
  running: "var(--ink)",
  failed: "var(--critical)",
  skipped: "var(--ink-faint)",
  pending: "var(--ink-faint)",
};

export function Stepper({ steps }: { steps: JobStep[] }) {
  const { t } = useI18n();
  const done = steps.filter((s) => s.status === "done").length;
  const counted = steps.filter((s) => s.status !== "skipped").length;
  const percent = counted ? Math.round((done / counted) * 100) : 0;

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <span className="hint">{t.stepper.progress({ done, total: counted })}</span>
        <span className="hint">{percent}%</span>
      </div>
      <div
        className="meter mt-2"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span style={{ width: `${percent}%` }} />
      </div>

      <ol className="mt-5 grid gap-0 divide-rows">
        {steps.map((step) => {
          const color = COLOR[step.status];
          const dim = step.status === "pending" || step.status === "skipped";
          return (
            <li
              key={step.key}
              className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2.5"
              style={dim ? { color: "var(--ink-faint)" } : undefined}
            >
              <span className="min-w-[190px] flex-1 text-[14px]">{step.label}</span>
              {step.detail && <span className="hint flex-1">{step.detail}</span>}
              <span
                className="inline-flex items-center gap-2 text-[12.5px] font-medium"
                style={{ color }}
              >
                {step.status === "running" && <span className="working" aria-hidden="true" />}
                {t.stepper[step.status]}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
