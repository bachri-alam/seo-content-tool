"use client";

import { useState } from "react";
import { CopyPanel } from "@/components/CopyPanel";
import { ListField, PairListField, TextField } from "@/components/FieldEditors";
import { useI18n } from "@/i18n/provider";
import { outlineToMarkdown, type OutlineLabels } from "@/lib/artifactMarkdown";
import { SaveStatus, useArtifactSaver } from "@/components/useArtifactSaver";
import type { ContentOutline, OutlineSection } from "@/lib/types";

const emptySection = (): OutlineSection => ({
  heading: "",
  level: 2,
  purpose: "",
  keyPoints: [],
  entities: [],
  queries: [],
  recommendedWords: 200,
});

export function OutlineEditor({
  outline: initial,
  jobId,
  onChanged,
}: {
  outline: ContentOutline;
  jobId: string;
  onChanged: () => void;
}) {
  const { t, fmt } = useI18n();
  const [outline, setOutline] = useState<ContentOutline>(initial);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const { state, setState, markDirty, save } = useArtifactSaver(jobId, onChanged);

  const set = <K extends keyof ContentOutline>(key: K, value: ContentOutline[K]) => {
    setOutline((current) => ({ ...current, [key]: value }));
    markDirty();
  };

  const setSection = (index: number, patch: Partial<OutlineSection>) =>
    set(
      "sections",
      outline.sections.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    );

  const moveSection = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= outline.sections.length) return;
    const next = [...outline.sections];
    [next[index], next[target]] = [next[target], next[index]];
    set("sections", next);
  };

  const totalWords = outline.sections.reduce((sum, s) => sum + (s.recommendedWords || 0), 0);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <h2 className="text-[19px]">{t.editor.outlineTitle}</h2>
          <span className="hint">
            {t.editor.outlineSummary({
              sections: outline.sections.length,
              words: fmt.n(totalWords),
            })}
          </span>
          <SaveStatus state={state} />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn btn-primary btn-sm"
            disabled={state.kind === "saving"}
            onClick={() => save({ outline })}
          >
            {t.common.save}
          </button>
          <a
            className="btn btn-secondary btn-sm"
            href={`/api/jobs/${jobId}/export?file=outline.json`}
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
          <span>{t.editor.outlineDeleteConfirm}</span>
          <span className="flex gap-2">
            <button
              className="btn btn-critical btn-sm"
              onClick={async () => {
                await save({ outline: null });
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
        title={t.copy.outlineTitle}
        markdown={outlineToMarkdown(outline, outlineLabels(t))}
        buttonLabel={t.copy.copyOutline}
      />

      <p className="hint">{t.editor.outlineNote}</p>

      <section className="card grid gap-5 p-6">
        <h3 className="text-[15px]">{t.editor.section.pageMetadata}</h3>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label={t.editor.field.title} value={outline.title} onChange={(v) => set("title", v)} />
          <TextField label={t.editor.field.h1} value={outline.h1} onChange={(v) => set("h1", v)} />
          <TextField
            label={t.editor.field.metaTitle}
            value={outline.metaTitle}
            onChange={(v) => set("metaTitle", v)}
            limit={60}
          />
          <TextField label={t.editor.field.slug} value={outline.slug} onChange={(v) => set("slug", v)} />
          <TextField
            label={t.editor.field.metaDescription}
            value={outline.metaDescription}
            onChange={(v) => set("metaDescription", v)}
            multiline
            rows={2}
            limit={160}
            className="sm:col-span-2"
          />
        </div>
      </section>

      <div className="grid gap-4">
        {outline.sections.map((section, index) => (
          <section key={index} className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="pill">{t.editor.sectionNumber({ index: index + 1 })}</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  className="btn btn-quiet btn-sm"
                  onClick={() => moveSection(index, -1)}
                  disabled={index === 0}
                >
                  {t.editor.moveUp}
                </button>
                <button
                  type="button"
                  className="btn btn-quiet btn-sm"
                  onClick={() => moveSection(index, 1)}
                  disabled={index === outline.sections.length - 1}
                >
                  {t.editor.moveDown}
                </button>
                <button
                  type="button"
                  className="btn btn-quiet btn-sm"
                  style={{ color: "var(--critical)" }}
                  onClick={() =>
                    set(
                      "sections",
                      outline.sections.filter((_, i) => i !== index),
                    )
                  }
                >
                  {t.editor.remove}
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-4">
              <div className="grid gap-4 sm:grid-cols-[1fr_110px_140px]">
                <TextField
                  label={t.editor.field.heading}
                  value={section.heading}
                  onChange={(v) => setSection(index, { heading: v })}
                />
                <div>
                  <label className="label">{t.editor.field.level}</label>
                  <select
                    className="select mt-2"
                    value={section.level}
                    onChange={(e) => setSection(index, { level: Number(e.target.value) })}
                  >
                    {[2, 3, 4].map((l) => (
                      <option key={l} value={l}>
                        H{l}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">{t.editor.field.targetWords}</label>
                  <input
                    className="input mt-2"
                    type="number"
                    min={0}
                    value={section.recommendedWords}
                    onChange={(e) =>
                      setSection(index, { recommendedWords: Number(e.target.value) || 0 })
                    }
                  />
                </div>
              </div>

              <TextField
                label={t.editor.field.purpose}
                value={section.purpose}
                onChange={(v) => setSection(index, { purpose: v })}
                multiline
                rows={2}
              />

              <ListField
                label={t.editor.field.keyPoints}
                items={section.keyPoints}
                onChange={(v) => setSection(index, { keyPoints: v })}
                placeholder={t.editor.add.keyPoint}
                multiline
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <ListField
                  label={t.editor.field.entities}
                  items={section.entities}
                  onChange={(v) => setSection(index, { entities: v })}
                  placeholder={t.editor.add.entity}
                />
                <ListField
                  label={t.editor.field.questionsAnswered}
                  items={section.queries}
                  onChange={(v) => setSection(index, { queries: v })}
                  placeholder={t.editor.add.question}
                />
              </div>
            </div>
          </section>
        ))}

        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => set("sections", [...outline.sections, emptySection()])}
        >
          {t.editor.add.section}
        </button>
      </div>

      <section className="card grid gap-5 p-6">
        <h3 className="text-[15px]">{t.editor.section.closing}</h3>
        <PairListField
          label={t.editor.field.faq}
          items={outline.faq ?? []}
          keys={["question", "answerDirection"]}
          labels={[t.editor.field.question, t.editor.field.howToAnswer]}
          onChange={(v) => set("faq", v)}
          addLabel={t.editor.add.question}
        />
        <TextField
          label={t.editor.field.writerNote}
          value={outline.closingNote}
          onChange={(v) => set("closingNote", v)}
          multiline
          rows={2}
        />
      </section>

      {state.kind === "error" && (
        <div className="notice notice-critical">
          <p className="font-medium">{t.common.saveFailed}</p>
          <p className="mt-2">{state.message}</p>
          <button
            className="btn btn-secondary btn-sm mt-3"
            onClick={() => {
              setState({ kind: "dirty" });
              void save({ outline });
            }}
          >
            {t.common.trySavingAgain}
          </button>
        </div>
      )}
    </div>
  );
}

function outlineLabels(t: ReturnType<typeof useI18n>["t"]): OutlineLabels {
  return {
    title: t.editor.outlineTitle,
    fields: t.editor.field,
    tableHeads: { field: t.editor.field.heading, value: t.editor.field.title },
    sectionLabel: (index) => `${index}.`,
    aboutWords: (words) => t.common.words({ count: String(words) }),
    headingLevel: (level) => `H${level}`,
  };
}
