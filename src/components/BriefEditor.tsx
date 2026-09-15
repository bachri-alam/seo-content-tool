"use client";

import { useState } from "react";
import { CopyPanel } from "@/components/CopyPanel";
import { ListField, PairListField, TextField } from "@/components/FieldEditors";
import { useI18n } from "@/i18n/provider";
import { briefToMarkdown, type BriefLabels } from "@/lib/artifactMarkdown";
import { SaveStatus, useArtifactSaver } from "@/components/useArtifactSaver";
import type { SeoBrief } from "@/lib/types";

export function BriefEditor({
  brief: initial,
  jobId,
  onChanged,
}: {
  brief: SeoBrief;
  jobId: string;
  onChanged: () => void;
}) {
  const { t } = useI18n();
  const [brief, setBrief] = useState<SeoBrief>(initial);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const { state, setState, markDirty, save } = useArtifactSaver(jobId, onChanged);

  const set = <K extends keyof SeoBrief>(key: K, value: SeoBrief[K]) => {
    setBrief((current) => ({ ...current, [key]: value }));
    markDirty();
  };

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <h2 className="text-[19px]">{t.editor.briefTitle}</h2>
          <SaveStatus state={state} />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn btn-primary btn-sm"
            disabled={state.kind === "saving"}
            onClick={() => save({ brief })}
          >
            {t.common.save}
          </button>
          <a
            className="btn btn-secondary btn-sm"
            href={`/api/jobs/${jobId}/export?file=brief.json`}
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
          <span>{t.editor.briefDeleteConfirm}</span>
          <span className="flex gap-2">
            <button
              className="btn btn-critical btn-sm"
              onClick={async () => {
                await save({ brief: null });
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
        title={t.copy.briefTitle}
        markdown={briefToMarkdown(brief, briefLabels(t))}
        buttonLabel={t.copy.copyBrief}
      />

      <p className="hint">{t.editor.briefNote}</p>

      <section className="card grid gap-5 p-6">
        <h3 className="text-[15px]">{t.editor.section.positioning}</h3>
        <TextField label={t.editor.field.topic} value={brief.topic} onChange={(v) => set("topic", v)} />
        <TextField
          label={t.editor.field.intro}
          value={brief.introSuggestion}
          onChange={(v) => set("introSuggestion", v)}
          multiline
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label={t.editor.field.mainKeyword}
            value={brief.mainKeyword}
            onChange={(v) => set("mainKeyword", v)}
          />
          <TextField
            label={t.editor.field.slug}
            value={brief.slugSuggestion}
            onChange={(v) => set("slugSuggestion", v)}
          />
        </div>
        <TextField
          label={t.editor.field.contentAngle}
          value={brief.contentAngle}
          onChange={(v) => set("contentAngle", v)}
          multiline
        />
        <ListField
          label={t.editor.field.relatedKeywords}
          items={brief.relatedKeywords}
          onChange={(v) => set("relatedKeywords", v)}
          placeholder={t.editor.add.keyword}
        />
      </section>

      <section className="card grid gap-5 p-6">
        <h3 className="text-[15px]">{t.editor.section.titles}</h3>
        <ListField
          label={t.editor.field.metaTitleOptions}
          items={brief.metaTitleSuggestions}
          onChange={(v) => set("metaTitleSuggestions", v)}
          placeholder={t.editor.add.metaTitle}
        />
        <ListField
          label={t.editor.field.metaDescriptionOptions}
          items={brief.metaDescriptionSuggestions}
          onChange={(v) => set("metaDescriptionSuggestions", v)}
          placeholder={t.editor.add.metaDescription}
          multiline
        />
        <ListField
          label={t.editor.field.h1Options}
          items={brief.h1Suggestions}
          onChange={(v) => set("h1Suggestions", v)}
          placeholder={t.editor.add.h1}
        />
      </section>

      <section className="card grid gap-5 p-6">
        <h3 className="text-[15px]">{t.editor.section.intent}</h3>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label={t.editor.field.searchIntent}
            value={brief.searchIntent}
            onChange={(v) => set("searchIntent", v)}
            multiline
            rows={2}
          />
          <TextField
            label={t.editor.field.userIntent}
            value={brief.userIntent}
            onChange={(v) => set("userIntent", v)}
            multiline
            rows={2}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <ListField
            label={t.editor.field.painPoints}
            items={brief.painPoints}
            onChange={(v) => set("painPoints", v)}
            placeholder={t.editor.add.painPoint}
            multiline
          />
          <ListField
            label={t.editor.field.solutions}
            items={brief.solutions}
            onChange={(v) => set("solutions", v)}
            placeholder={t.editor.add.solution}
            multiline
          />
        </div>
      </section>

      <section className="card grid gap-5 p-6">
        <h3 className="text-[15px]">{t.editor.section.coverage}</h3>
        <div className="grid gap-5 sm:grid-cols-2">
          <ListField
            label={t.editor.field.semanticQueries}
            items={brief.semanticQueries}
            onChange={(v) => set("semanticQueries", v)}
            placeholder={t.editor.add.query}
          />
          <ListField
            label={t.editor.field.entityQueries}
            items={brief.entityQueries}
            onChange={(v) => set("entityQueries", v)}
            placeholder={t.editor.add.entity}
          />
          <ListField
            label={t.editor.field.contentGaps}
            items={brief.contentGap}
            onChange={(v) => set("contentGap", v)}
            placeholder={t.editor.add.gap}
            multiline
          />
          <ListField
            label={t.editor.field.competitorGaps}
            items={brief.competitorGap}
            onChange={(v) => set("competitorGap", v)}
            placeholder={t.editor.add.competitorGap}
            multiline
          />
        </div>
        <PairListField
          label={t.editor.field.keywordCoverage}
          items={brief.keywordCoverage ?? []}
          keys={["term", "note"]}
          labels={[t.editor.field.term, t.editor.field.whereItAppears]}
          onChange={(v) => set("keywordCoverage", v)}
          addLabel={t.editor.add.term}
        />
      </section>

      <section className="card grid gap-5 p-6">
        <h3 className="text-[15px]">{t.editor.section.structure}</h3>
        <TextField
          label={t.editor.field.contentFormat}
          value={brief.contentFormat}
          onChange={(v) => set("contentFormat", v)}
          multiline
          rows={2}
        />
        <ListField
          label={t.editor.field.headingSkeleton}
          items={brief.headingFormat}
          onChange={(v) => set("headingFormat", v)}
          placeholder={t.editor.add.heading}
        />
        <PairListField
          label={t.editor.field.faq}
          items={brief.faq ?? []}
          keys={["question", "answerDirection"]}
          labels={[t.editor.field.question, t.editor.field.howToAnswer]}
          onChange={(v) => set("faq", v)}
          addLabel={t.editor.add.question}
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
              void save({ brief });
            }}
          >
            {t.common.trySavingAgain}
          </button>
        </div>
      )}
    </div>
  );
}

/** The copied document follows whichever language the reader is using. */
function briefLabels(t: ReturnType<typeof useI18n>["t"]): BriefLabels {
  return {
    title: t.editor.briefTitle,
    sections: {
      positioning: t.editor.section.positioning,
      titles: t.editor.section.titles,
      intent: t.editor.section.intent,
      coverage: t.editor.section.coverage,
      structure: t.editor.section.structure,
    },
    fields: t.editor.field,
    tableHeads: { term: t.editor.field.term, where: t.editor.field.whereItAppears },
  };
}
