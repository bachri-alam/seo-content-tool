"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BriefEditor } from "@/components/BriefEditor";
import { ContinuePanel } from "@/components/ContinuePanel";
import { CopyButton } from "@/components/CopyButton";
import { Trans } from "@/i18n/Trans";
import { ContentEditor } from "@/components/ContentEditor";
import { OutlineEditor } from "@/components/OutlineEditor";
import { ResearchData } from "@/components/ResearchData";
import { ScoreCard } from "@/components/ScoreCard";
import { SerpTable } from "@/components/SerpTable";
import { Stepper } from "@/components/Stepper";
import { useI18n } from "@/i18n/provider";
import { briefToMarkdown, bundleToMarkdown, outlineToMarkdown } from "@/lib/artifactMarkdown";
import { DEPTHS } from "@/lib/catalog";
import { markdownToHtml } from "@/lib/markdown";
import type { Job } from "@/lib/types";

const LIVE_STATUSES = new Set([
  "pending",
  "searching",
  "scraping",
  "classifying",
  "analyzing",
  "scoring",
  "aggregating",
  "briefing",
  "outlining",
  "writing",
  "optimizing",
]);

type Tab = "results" | "brief" | "outline" | "content" | "data";

export function JobView({ id }: { id: string }) {
  const { t, fmt } = useI18n();
  const [job, setJob] = useState<Job | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [tabOverride, setTabOverride] = useState<Tab | null>(null);
  const [depthOverride, setDepthOverride] = useState<string | null>(null);
  const [continuing, setContinuing] = useState(false);
  const [pollKey, setPollKey] = useState(0);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/jobs/${id}`, { cache: "no-store" });
      if (res.status === 404) {
        setNotFound(true);
        return null;
      }
      const data = (await res.json()) as Job;
      setJob(data);
      setLoadError("");
      return data;
    } catch (err) {
      setLoadError((err as Error).message);
      return null;
    }
  }, [id]);

  /**
   * While a job runs the page asks for progress only. The full document holds
   * every scraped competitor page and reaches several hundred kilobytes, so
   * polling it every two seconds would move a hundred megabytes over one run.
   * The whole document is fetched once at the start and again when the work
   * stops, which is when new results actually exist.
   */
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let alive = true;

    const poll = async () => {
      try {
        const res = await fetch(`/api/jobs/${id}/status`, { cache: "no-store" });
        if (!res.ok) return void (await load());
        const progress = (await res.json()) as Pick<
          Job,
          | "status"
          | "steps"
          | "warnings"
          | "error"
          | "decision"
          | "aiEnabled"
          | "editedAt"
          | "costEstimate"
          | "updatedAt"
        >;
        if (!alive) return;

        if (LIVE_STATUSES.has(progress.status)) {
          setJob((current) => (current ? { ...current, ...progress } : current));
          timer = setTimeout(poll, 2000);
        } else {
          // The work stopped, so there is something new worth downloading.
          await load();
        }
      } catch (err) {
        if (alive) setLoadError((err as Error).message);
      }
    };

    const start = async () => {
      const data = await load();
      if (alive && data && LIVE_STATUSES.has(data.status)) await poll();
    };
    void start();

    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [id, load, pollKey]);

  // Both of these are derived rather than synchronised in an effect: the tab
  // follows the job until someone picks one, and the depth follows the job
  // until someone changes it.
  const defaultTab: Tab =
    job?.status === "completed"
      ? job.finalContent || job.draft
        ? "content"
        : job.outline
          ? "outline"
          : job.brief
            ? "brief"
            : "results"
      : "results";
  const tab = tabOverride ?? defaultTab;
  const depth = depthOverride ?? job?.input.depth ?? "full";
  const setTab = (next: Tab) => setTabOverride(next);
  const setDepth = (next: string) => setDepthOverride(next);

  async function continueGeneration(options: { depth?: string; restartFrom?: string } = {}) {
    setContinuing(true);
    await fetch(`/api/jobs/${id}/continue`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ depth: options.depth ?? depth, restartFrom: options.restartFrom }),
    });
    setTabOverride(null);
    setContinuing(false);
    setPollKey((k) => k + 1);
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-[620px] px-6 py-16">
        <h1 className="text-[22px]">{t.job.notFoundTitle}</h1>
        <p className="hint mt-2">{t.job.notFoundBody}</p>
        <div className="mt-6 flex gap-2">
          <Link href="/" className="btn btn-primary">
            {t.job.startNew}
          </Link>
          <Link href="/history" className="btn btn-secondary">
            {t.job.openHistory}
          </Link>
        </div>
      </div>
    );
  }

  if (loadError && !job) {
    return (
      <div className="mx-auto max-w-[620px] px-6 py-16">
        <h1 className="text-[22px]">{t.job.unreachableTitle}</h1>
        <p className="hint mt-2">{loadError}</p>
        <p className="hint mt-2">{t.job.unreachableBody}</p>
        <button className="btn btn-primary mt-6" onClick={() => setPollKey((k) => k + 1)}>
          {t.common.tryAgain}
        </button>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="mx-auto max-w-[620px] px-6 py-16">
        <p className="hint inline-flex items-center gap-2">
          <span className="working" aria-hidden="true" />
          {t.job.loading}
        </p>
      </div>
    );
  }

  const live = LIVE_STATUSES.has(job.status);
  const gate = job.status === "awaiting_decision";
  const researchSteps = job.steps.slice(0, 5);
  const showAllSteps = job.decision === "continue" || job.status === "completed";
  const hasContent = Boolean(job.finalContent || job.draft);
  const contentTypeLabel =
    t.catalog.contentType[job.input.contentType]?.label ?? job.input.contentTypeLabel;

  // Brief, outline and content in one document, built from what is already in
  // memory so the button does not have to go back to the server.
  const everything =
    job.brief || job.outline || hasContent
      ? bundleToMarkdown({
          heading: job.input.keyword,
          meta: [
            [t.research.country, job.input.countryLabel],
            [t.research.contentType, job.input.contentTypeLabel],
            [t.research.language, job.input.languageLabel],
            ...(job.score
              ? ([[t.score.fitTitle, `${job.score.score}%`]] as [string, string][])
              : []),
          ],
          brief: job.brief
            ? briefToMarkdown(job.brief, {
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
              })
            : undefined,
          outline: job.outline
            ? outlineToMarkdown(job.outline, {
                title: t.editor.outlineTitle,
                fields: t.editor.field,
                tableHeads: { field: t.editor.field.heading, value: t.editor.field.title },
                sectionLabel: (index) => `${index}.`,
                aboutWords: (words) => t.common.words({ count: String(words) }),
                headingLevel: (level) => `H${level}`,
              })
            : undefined,
          content: job.finalContent ?? job.draft,
          contentLabel: t.editor.finalTitle,
        })
      : "";

  const TABS: { key: Tab; label: string; enabled: boolean }[] = [
    { key: "results", label: t.job.tabs.results, enabled: true },
    {
      key: "brief",
      label: t.job.tabs.brief,
      enabled: Boolean(job.brief) || job.status === "completed",
    },
    {
      key: "outline",
      label: t.job.tabs.outline,
      enabled: Boolean(job.outline) || (job.status === "completed" && Boolean(job.brief)),
    },
    {
      key: "content",
      label: t.job.tabs.content,
      enabled: hasContent || (job.status === "completed" && Boolean(job.outline)),
    },
    { key: "data", label: t.job.tabs.data, enabled: Boolean(job.serp?.length) },
  ];

  return (
    <div className="mx-auto w-full max-w-[1160px] px-6 py-8">
      <header className="flex flex-wrap items-start justify-between gap-5">
        <div className="min-w-0">
          <p className="label">{t.job.keywordLabel}</p>
          <h1 className="mt-1.5 text-[26px] leading-tight">{job.input.keyword}</h1>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="pill">
              {t.catalog.country[job.input.country] ?? job.input.countryLabel}
            </span>
            <span className="pill">{contentTypeLabel}</span>
            <span className="pill">
              {t.catalog.language[job.input.language] ?? job.input.languageLabel}
            </span>
            <span className="pill">
              {t.catalog.depth[job.input.depth ?? "full"]?.label ?? job.input.depthLabel}
            </span>
            {job.serpProvider && (
              <span className="pill">{t.job.resultsVia({ provider: job.serpProvider })}</span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {everything && (
            <CopyButton
              text={everything}
              html={markdownToHtml(everything)}
              label={t.copy.copyEverything}
            />
          )}
          <a
            className="btn btn-secondary btn-sm"
            href={`/api/jobs/${job.id}/export?file=bundle.md`}
          >
            {t.job.downloadAll}
          </a>
          <Link className="btn btn-secondary btn-sm" href="/">
            {t.job.newResearch}
          </Link>
        </div>
      </header>

      {job.warnings.length > 0 && (
        <div className="mt-5 grid gap-2">
          {job.warnings.map((w, i) => (
            <p key={i} className="notice notice-caution">
              {w}
            </p>
          ))}
        </div>
      )}

      {job.status === "failed" && job.error && (
        <div className="notice notice-critical mt-5">
          <p className="font-medium">{t.job.failedTitle}</p>
          <p className="mt-2">{job.error}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {job.score && (
              <button className="btn btn-secondary btn-sm" onClick={() => continueGeneration()}>
                {t.job.runAgain}
              </button>
            )}
            <Link className="btn btn-secondary btn-sm" href="/settings">
              {t.job.checkSettings}
            </Link>
            <Link className="btn btn-secondary btn-sm" href="/">
              {t.job.differentKeyword}
            </Link>
            <Link className="btn btn-secondary btn-sm" href="/tutorial#troubleshooting">
              {t.job.troubleshooting}
            </Link>
          </div>
        </div>
      )}

      {(live || job.status === "failed" || !job.score) && (
        <section className="card mt-5 p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-[15px]">
              {live
                ? (t.job.phase[job.status as keyof typeof t.job.phase] ?? t.job.working)
                : t.job.progress}
            </h2>
            {live && <span className="hint">{t.job.leaveOpen}</span>}
          </div>
          <div className="mt-4">
            <Stepper steps={showAllSteps ? job.steps : researchSteps} />
          </div>
        </section>
      )}

      {gate && job.score && (
        <section className="card mt-5 p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-[15px]">
              {job.score.score >= 50 ? t.job.gate.supported : t.job.gate.low}
            </h2>
            <Link href="/tutorial#reading-the-score" className="link text-[13px]">
              {t.job.gate.readScore}
            </Link>
          </div>
          <p className="hint mt-2 max-w-[680px]">
            {job.score.score >= 50
              ? t.job.gate.supportedBody({ type: contentTypeLabel })
              : t.job.gate.lowBody({
                  matched: job.score.matchedCount,
                  evaluated: job.score.evaluatedCount,
                  type: contentTypeLabel,
                }) +
                (job.score.recommendedUserTypeLabel &&
                job.score.recommendedUserTypeLabel !== job.input.contentTypeLabel
                  ? t.job.gate.recommend({ type: job.score.recommendedUserTypeLabel })
                  : t.job.gate.deliberate)}
          </p>

          {!job.aiEnabled && (
            <p className="notice notice-caution mt-4">
              <Trans
                text={t.job.gate.noAi}
                slots={{
                  settings: (
                    <Link href="/settings" className="link">
                      {t.nav.settings}
                    </Link>
                  ),
                }}
              />
            </p>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-[minmax(0,320px)_auto] sm:items-end">
            <div>
              <label className="label" htmlFor="gate-depth">
                {t.job.gate.runUpTo}
              </label>
              <select
                id="gate-depth"
                className="select mt-2"
                value={depth}
                onChange={(e) => setDepth(e.target.value)}
              >
                {DEPTHS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                className="btn btn-primary"
                onClick={() => continueGeneration({ depth })}
                disabled={continuing || !job.aiEnabled}
              >
                {continuing ? t.common.starting : t.job.gate.generate}
              </button>
              <Link className="btn btn-secondary" href="/">
                {t.job.gate.startOver}
              </Link>
            </div>
          </div>
          <p className="hint mt-3">{DEPTHS.find((d) => d.value === depth)?.description}</p>
        </section>
      )}

      {job.status === "completed" && (
        <ContinuePanel job={job} onRun={continueGeneration} busy={continuing} />
      )}

      {job.score && (
        <>
          <div className="scroll-x mt-8 flex gap-1 border-b border-[var(--line)]">
            {TABS.filter((t) => t.enabled).map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                aria-current={tab === t.key ? "true" : undefined}
                className="relative whitespace-nowrap px-4 py-2.5 text-[14px]"
                style={
                  tab === t.key
                    ? { color: "var(--ink)", fontWeight: 500 }
                    : { color: "var(--ink-faint)" }
                }
              >
                {t.label}
                {tab === t.key && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 -bottom-px block h-[2px]"
                    style={{ background: "var(--ink)" }}
                  />
                )}
              </button>
            ))}
          </div>

          <div className="pt-6">
            {tab === "results" && (
              <div className="grid gap-5">
                <ScoreCard
                  score={job.score}
                  intent={job.intent}
                  contentTypeLabel={job.input.contentTypeLabel}
                />
                {job.serp && <SerpTable serp={job.serp} score={job.score} pages={job.pages} />}
                <ScoreMath job={job} />
              </div>
            )}

            {tab === "brief" &&
              (job.brief ? (
                <BriefEditor brief={job.brief} jobId={job.id} onChanged={() => void load()} />
              ) : (
                <EmptyArtifact
                  starting={t.common.starting}
                  title={t.job.empty.briefTitle}
                  body={t.job.empty.briefBody}
                  action={
                    job.status === "completed" && job.aiEnabled
                      ? {
                          label: t.job.empty.briefAction,
                          run: () => continueGeneration({ depth: "brief" }),
                        }
                      : undefined
                  }
                  busy={continuing}
                />
              ))}

            {tab === "outline" &&
              (job.outline ? (
                <OutlineEditor outline={job.outline} jobId={job.id} onChanged={() => void load()} />
              ) : (
                <EmptyArtifact
                  starting={t.common.starting}
                  title={t.job.empty.outlineTitle}
                  body={t.job.empty.outlineBody}
                  action={
                    job.status === "completed" && job.aiEnabled
                      ? {
                          label: t.job.empty.outlineAction,
                          run: () => continueGeneration({ depth: "outline" }),
                        }
                      : undefined
                  }
                  busy={continuing}
                />
              ))}

            {tab === "content" &&
              (hasContent ? (
                <ContentEditor
                  key={job.finalContent ? "final" : "draft"}
                  content={job.finalContent ?? job.draft ?? ""}
                  field={job.finalContent ? "finalContent" : "draft"}
                  jobId={job.id}
                  qa={job.qa}
                  title={job.finalContent ? t.editor.finalTitle : t.editor.draftTitle}
                  onChanged={() => void load()}
                />
              ) : (
                <EmptyArtifact
                  starting={t.common.starting}
                  title={t.job.empty.contentTitle}
                  body={t.job.empty.contentBody}
                  action={
                    job.status === "completed" && job.aiEnabled
                      ? {
                          label: t.job.empty.contentAction,
                          run: () => continueGeneration({ depth: "draft" }),
                        }
                      : undefined
                  }
                  busy={continuing}
                />
              ))}

            {tab === "data" && <ResearchData job={job} />}
          </div>
        </>
      )}

      {job.costEstimate && job.costEstimate.calls > 0 && (
        <p className="hint mt-8">
          {t.job.cost({
            calls: job.costEstimate.calls,
            input: fmt.n(job.costEstimate.inputTokens),
            output: fmt.n(job.costEstimate.outputTokens),
          })}
          {job.editedAt ? t.job.editedByHand : ""}
        </p>
      )}
    </div>
  );
}

function EmptyArtifact({
  title,
  body,
  action,
  busy,
  starting,
}: {
  title: string;
  body: string;
  action?: { label: string; run: () => void };
  busy?: boolean;
  starting: string;
}) {
  return (
    <div className="card p-8 text-center">
      <h2 className="text-[16px]">{title}</h2>
      <p className="hint mx-auto mt-2 max-w-[440px]">{body}</p>
      {action && (
        <button className="btn btn-primary mt-5" onClick={action.run} disabled={busy}>
          {busy ? starting : action.label}
        </button>
      )}
    </div>
  );
}

function ScoreMath({ job }: { job: Job }) {
  const { t } = useI18n();
  if (!job.score) return null;
  return (
    <section className="card p-6">
      <h2 className="text-[15px]">{t.job.math.title}</h2>
      <p className="hint mt-2 max-w-[680px]">
        {t.job.math.body({
          type: t.catalog.contentType[job.input.contentType]?.label ?? job.input.contentTypeLabel,
        })}
      </p>
      <div className="scroll-x mt-4">
        <table className="w-full min-w-[520px] border-collapse text-[13.5px]">
          <thead>
            <tr className="text-left text-[var(--ink-muted)]">
              <th className="border-b border-[var(--line)] py-2 pr-4 font-medium">
                {t.job.math.rank}
              </th>
              <th className="border-b border-[var(--line)] py-2 pr-4 font-medium">
                {t.job.math.weight}
              </th>
              <th className="border-b border-[var(--line)] py-2 pr-4 font-medium">
                {t.job.math.detected}
              </th>
              <th className="border-b border-[var(--line)] py-2 pr-4 font-medium">
                {t.job.math.match}
              </th>
              <th className="border-b border-[var(--line)] py-2 text-right font-medium">
                {t.job.math.change}
              </th>
            </tr>
          </thead>
          <tbody>
            {job.score.lines.map((l) => (
              <tr key={l.rank}>
                <td className="border-b border-[var(--line)] py-2 pr-4 tabular-nums">{l.rank}</td>
                <td className="border-b border-[var(--line)] py-2 pr-4 tabular-nums text-[var(--ink-muted)]">
                  {l.weight}%
                </td>
                <td className="border-b border-[var(--line)] py-2 pr-4 text-[var(--ink-muted)]">
                  {l.detectedType}
                </td>
                <td className="border-b border-[var(--line)] py-2 pr-4">
                  {l.match ? t.job.math.yes : t.job.math.no}
                </td>
                <td
                  className="border-b border-[var(--line)] py-2 text-right font-medium tabular-nums"
                  style={{ color: l.match ? "var(--positive)" : "var(--critical)" }}
                >
                  {l.delta > 0 ? "+" : ""}
                  {l.delta}%
                </td>
              </tr>
            ))}
            <tr>
              <td className="py-3 pr-4 font-medium" colSpan={4}>
                Total
              </td>
              <td className="display py-3 text-right text-[17px] tabular-nums">
                {job.score.score}%
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
