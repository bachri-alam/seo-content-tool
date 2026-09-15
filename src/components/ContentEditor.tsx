"use client";

import { useMemo, useState } from "react";
import { CopyPanel } from "@/components/CopyPanel";
import { RichTextEditor } from "@/components/RichTextEditor";
import { useI18n } from "@/i18n/provider";
import { SaveStatus, useArtifactSaver } from "@/components/useArtifactSaver";
import { splitFrontMatter } from "@/lib/frontMatter";
import { composeDocument, htmlToMarkdown, markdownToHtml } from "@/lib/markdown";
import type { QaReport } from "@/lib/types";

// The limits are structural; the wording comes from the dictionary.
const META_FIELDS = [
  { key: "title", labelKey: "title" as const },
  { key: "meta_title", labelKey: "metaTitle" as const, limit: 60 },
  { key: "meta_description", labelKey: "metaDescription" as const, limit: 160 },
  { key: "slug", labelKey: "slug" as const },
];

export function ContentEditor({
  content,
  jobId,
  field,
  title,
  qa,
  onChanged,
}: {
  content: string;
  jobId: string;
  field: "draft" | "finalContent";
  title: string;
  qa?: QaReport;
  onChanged: () => void;
}) {
  const initial = useMemo(() => splitFrontMatter(content), [content]);
  const [meta, setMeta] = useState<Record<string, string>>(initial.meta);
  const [html, setHtml] = useState(() => markdownToHtml(initial.body));
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const { t, fmt } = useI18n();
  const { state, setState, markDirty, save } = useArtifactSaver(jobId, onChanged);

  const currentMarkdown = () => composeDocument(meta, htmlToMarkdown(html));
  const words = htmlToMarkdown(html).split(/\s+/).filter(Boolean).length;

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <h2 className="text-[19px]">{title}</h2>
          <span className="hint">{t.common.words({ count: fmt.n(words) })}</span>
          <SaveStatus state={state} />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn btn-primary btn-sm"
            disabled={state.kind === "saving"}
            onClick={() => save({ [field]: currentMarkdown() })}
          >
            {t.common.save}
          </button>
          <a
            className="btn btn-secondary btn-sm"
            href={`/api/jobs/${jobId}/export?file=${field === "draft" ? "draft.md" : "final.md"}`}
          >
            {t.common.download}
          </a>
          <button className="btn btn-critical btn-sm" onClick={() => setConfirmingDelete(true)}>
            {t.common.delete}
          </button>
        </div>
      </div>

      {confirmingDelete && (
        <div className="notice notice-caution flex flex-wrap items-center justify-between gap-3">
          <span>{t.editor.contentDeleteConfirm}</span>
          <span className="flex gap-2">
            <button
              className="btn btn-critical btn-sm"
              onClick={async () => {
                await save({ [field]: null });
                setConfirmingDelete(false);
              }}
            >
              {t.common.deleteIt}
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => setConfirmingDelete(false)}>
              {t.common.keepIt}
            </button>
          </span>
        </div>
      )}

      <CopyPanel
        title={t.copy.contentTitle}
        markdown={htmlToMarkdown(html)}
        buttonLabel={t.copy.copyContent}
      />

      {qa && <QaPanel qa={qa} />}

      <div className="card p-6">
        <h3 className="text-[15px]">{t.editor.metadata}</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {META_FIELDS.map((f) => {
            const value = meta[f.key] ?? "";
            const over = f.limit ? value.length > f.limit : false;
            return (
              <div key={f.key} className={f.key === "meta_description" ? "sm:col-span-2" : ""}>
                <label className="label" htmlFor={`meta-${f.key}`}>
                  {t.editor.field[f.labelKey]}
                </label>
                <input
                  id={`meta-${f.key}`}
                  className="input mt-2"
                  value={value}
                  onChange={(e) => {
                    setMeta({ ...meta, [f.key]: e.target.value });
                    markDirty();
                  }}
                />
                {f.limit && (
                  <p className="hint mt-1.5" style={over ? { color: "var(--caution)" } : undefined}>
                    {value.length} of {f.limit} characters
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <RichTextEditor
        html={html}
        onChange={(next) => {
          setHtml(next);
          markDirty();
        }}
        placeholder={t.editor.bodyPlaceholder}
      />

      {state.kind === "error" && (
        <div className="notice notice-critical">
          <p className="font-medium">{t.common.saveFailed}</p>
          <p className="mt-2">{state.message}</p>
          <button
            className="btn btn-secondary btn-sm mt-3"
            onClick={() => {
              setState({ kind: "dirty" });
              void save({ [field]: currentMarkdown() });
            }}
          >
            {t.common.trySavingAgain}
          </button>
        </div>
      )}
    </div>
  );
}

function QaPanel({ qa }: { qa: QaReport }) {
  const { t } = useI18n();
  const tone = qa.score >= 85 ? "positive" : qa.score >= 70 ? "caution" : "critical";
  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-baseline gap-3">
        <h3 className="text-[15px]">SEO quality audit</h3>
        <span className="display text-[22px]" style={{ color: `var(--${tone})` }}>
          {qa.score}
          <span className="text-[13px] text-[var(--ink-faint)]"> of 100</span>
        </span>
        {qa.issues.length > 0 && (
          <span className="hint">
            {t.editor.qa.issues({
              count: qa.issues.length,
              label: qa.issues.length === 1 ? t.editor.qa.issue : t.editor.qa.issues_other,
            })}
          </span>
        )}
      </div>

      {qa.checks?.length > 0 && (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {qa.checks.map((c, i) => (
            <li key={i} className="flex gap-2 text-[13px]">
              <span
                aria-hidden="true"
                className="mt-[7px] inline-block h-[6px] w-[6px] shrink-0 rounded-full"
                style={{ background: c.passed ? "var(--positive)" : "var(--caution)" }}
              />
              <span>
                <span className="font-medium">{c.name}</span>
                {c.note && <span className="text-[var(--ink-muted)]"> {c.note}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
