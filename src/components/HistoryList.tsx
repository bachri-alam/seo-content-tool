"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/i18n/provider";
import type { JobSummary } from "@/lib/types";

function statusColor(status: string): string {
  if (status === "completed") return "var(--positive)";
  if (status === "failed") return "var(--critical)";
  if (status === "awaiting_decision") return "var(--caution)";
  return "var(--ink-faint)";
}

export function HistoryList({ jobs }: { jobs: JobSummary[] }) {
  const { t, fmt } = useI18n();
  const router = useRouter();
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (jobs.length === 0) {
    return (
      <div className="card p-10 text-center">
        <h2 className="text-[17px]">{t.history.emptyTitle}</h2>
        <p className="hint mx-auto mt-2 max-w-[420px]">{t.history.emptyBody}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/" className="btn btn-primary">
            {t.history.emptyAction}
          </Link>
          <Link href="/tutorial" className="btn btn-secondary">
            {t.home.openTutorial}
          </Link>
        </div>
      </div>
    );
  }

  async function remove(id: string) {
    setBusy(true);
    await fetch(`/api/jobs/${id}`, { method: "DELETE" });
    setBusy(false);
    setConfirming(null);
    router.refresh();
  }

  return (
    <section className="card divide-rows">
      {jobs.map((j) => (
        <div key={j.id}>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4">
            <Link href={`/jobs/${j.id}`} className="min-w-0 flex-1">
              <span className="block truncate text-[15px]">{j.keyword}</span>
              <span className="mt-0.5 block text-[12.5px] text-[var(--ink-faint)]">
                {t.catalog.country[j.country] ?? j.countryLabel} ·{" "}
                {t.catalog.contentType[j.contentType]?.label ?? j.contentTypeLabel} ·{" "}
                {t.catalog.language[j.language] ?? j.languageLabel} · {fmt.dateTime(j.createdAt)}
              </span>
            </Link>

            {typeof j.score === "number" && (
              <span
                className="display w-[72px] shrink-0 text-right text-[17px] tabular-nums"
                style={{
                  color:
                    j.score >= 50
                      ? "var(--positive)"
                      : j.score >= 0
                        ? "var(--caution)"
                        : "var(--critical)",
                }}
              >
                {j.score}%
              </span>
            )}

            <span
              className="w-[120px] shrink-0 text-right text-[12.5px] font-medium"
              style={{ color: statusColor(j.status) }}
            >
              {t.history.status[j.status as keyof typeof t.history.status] ??
                j.status.replace(/_/g, " ")}
            </span>

            <button
              className="btn btn-quiet btn-sm shrink-0"
              onClick={() => setConfirming(confirming === j.id ? null : j.id)}
            >
              {t.common.delete}
            </button>
          </div>

          {confirming === j.id && (
            <div className="notice notice-caution m-5 mt-0 flex flex-wrap items-center justify-between gap-3">
              <span>{t.history.confirmDelete}</span>
              <span className="flex gap-2">
                <button
                  className="btn btn-critical btn-sm"
                  disabled={busy}
                  onClick={() => remove(j.id)}
                >
                  {busy ? "Deleting" : "Delete it"}
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => setConfirming(null)}>
                  Keep it
                </button>
              </span>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
