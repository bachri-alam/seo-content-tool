import type { ContentOutline, SeoBrief } from "./types";

/**
 * Turns a brief or an outline into Markdown that survives a paste into Google
 * Docs, WordPress or Notion.
 *
 * Headings arrive as a parameter rather than being written in, so this module
 * stays free of React and of the interface language, and so a copied document
 * comes out in whichever language the person is reading.
 */

export interface BriefLabels {
  title: string;
  sections: {
    positioning: string;
    titles: string;
    intent: string;
    coverage: string;
    structure: string;
  };
  fields: Record<string, string>;
  tableHeads: { term: string; where: string };
}

export interface OutlineLabels {
  title: string;
  fields: Record<string, string>;
  tableHeads: { field: string; value: string };
  sectionLabel: (index: number) => string;
  aboutWords: (words: number) => string;
  headingLevel: (level: number) => string;
}

const blank = (value: unknown): boolean =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && value.trim() === "") ||
  (Array.isArray(value) && value.length === 0);

/** A labelled paragraph. Omitted entirely when there is nothing to say. */
function field(label: string, value?: string): string[] {
  return blank(value) ? [] : [`**${label}**`, "", value!.trim(), ""];
}

/** Unordered set. */
function bullets(label: string, items?: string[]): string[] {
  if (blank(items)) return [];
  return [`**${label}**`, "", ...items!.map((i) => `- ${i}`), ""];
}

/** Ranked options, where the order carries meaning. */
function numbered(label: string, items?: string[]): string[] {
  if (blank(items)) return [];
  return [`**${label}**`, "", ...items!.map((item, i) => `${i + 1}. ${item}`), ""];
}

function table(label: string, head: [string, string], rows: [string, string][]): string[] {
  if (!rows.length) return [];
  return [
    `**${label}**`,
    "",
    `| ${head[0]} | ${head[1]} |`,
    "| --- | --- |",
    ...rows.map(([a, b]) => `| ${escapeCell(a)} | ${escapeCell(b)} |`),
    "",
  ];
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\n+/g, " ").trim();
}

export function briefToMarkdown(brief: SeoBrief, labels: BriefLabels): string {
  const f = labels.fields;
  const lines: string[] = [`# ${labels.title}: ${brief.mainKeyword || brief.topic}`, ""];

  const summary: string[] = [];
  if (!blank(brief.mainKeyword)) summary.push(`**${f.mainKeyword}:** ${brief.mainKeyword}`);
  if (!blank(brief.slugSuggestion)) summary.push(`**${f.slug}:** ${brief.slugSuggestion}`);
  if (!blank(brief.contentFormat)) summary.push(`**${f.contentFormat}:** ${brief.contentFormat}`);
  if (summary.length) lines.push(...summary, "");

  lines.push(`## ${labels.sections.positioning}`, "");
  lines.push(...field(f.topic, brief.topic));
  lines.push(...field(f.intro, brief.introSuggestion));
  lines.push(...field(f.contentAngle, brief.contentAngle));
  lines.push(...bullets(f.relatedKeywords, brief.relatedKeywords));

  lines.push(`## ${labels.sections.titles}`, "");
  lines.push(...numbered(f.metaTitleOptions, brief.metaTitleSuggestions));
  lines.push(...numbered(f.metaDescriptionOptions, brief.metaDescriptionSuggestions));
  lines.push(...numbered(f.h1Options, brief.h1Suggestions));

  lines.push(`## ${labels.sections.intent}`, "");
  lines.push(...field(f.searchIntent, brief.searchIntent));
  lines.push(...field(f.userIntent, brief.userIntent));
  lines.push(...bullets(f.painPoints, brief.painPoints));
  lines.push(...bullets(f.solutions, brief.solutions));

  lines.push(`## ${labels.sections.coverage}`, "");
  lines.push(...bullets(f.semanticQueries, brief.semanticQueries));
  lines.push(...bullets(f.entityQueries, brief.entityQueries));
  lines.push(...bullets(f.contentGaps, brief.contentGap));
  lines.push(...bullets(f.competitorGaps, brief.competitorGap));
  lines.push(
    ...table(
      f.keywordCoverage,
      [labels.tableHeads.term, labels.tableHeads.where],
      (brief.keywordCoverage ?? [])
        .filter((k) => !blank(k.term))
        .map((k) => [k.term, k.note ?? ""] as [string, string]),
    ),
  );

  lines.push(`## ${labels.sections.structure}`, "");
  lines.push(...numbered(f.headingSkeleton, brief.headingFormat));
  if (brief.faq?.length) {
    lines.push(`**${f.faq}**`, "");
    brief.faq.forEach((item, i) => {
      lines.push(`${i + 1}. **${item.question}**`);
      if (!blank(item.answerDirection)) lines.push(`   ${item.answerDirection}`);
    });
    lines.push("");
  }

  return tidy(lines);
}

export function outlineToMarkdown(outline: ContentOutline, labels: OutlineLabels): string {
  const f = labels.fields;
  const lines: string[] = [`# ${labels.title}: ${outline.title || outline.h1}`, ""];

  const meta: [string, string][] = [
    [f.h1, outline.h1],
    [f.metaTitle, outline.metaTitle],
    [f.metaDescription, outline.metaDescription],
    [f.slug, outline.slug],
  ].filter(([, v]) => !blank(v)) as [string, string][];

  if (meta.length) {
    lines.push(`| ${labels.tableHeads.field} | ${labels.tableHeads.value} |`);
    lines.push("| --- | --- |");
    for (const [k, v] of meta) lines.push(`| ${k} | ${escapeCell(v)} |`);
    lines.push("");
  }

  outline.sections.forEach((section, index) => {
    // An outline describes a document, it is not the document, so its own
    // heading depth must not impersonate the article's. The intended level is
    // stated in words instead.
    lines.push(
      `## ${labels.sectionLabel(index + 1)} ${section.heading} (${labels.headingLevel(section.level)}, ${labels.aboutWords(section.recommendedWords)})`,
      "",
    );
    if (!blank(section.purpose)) lines.push(`${f.purpose}: ${section.purpose}`, "");
    if (section.keyPoints?.length) {
      lines.push(...section.keyPoints.map((p) => `- ${p}`), "");
    }
    if (section.entities?.length) lines.push(`${f.entities}: ${section.entities.join(", ")}`);
    if (section.queries?.length) {
      lines.push(`${f.questionsAnswered}: ${section.queries.join(", ")}`);
    }
    if (section.entities?.length || section.queries?.length) lines.push("");
  });

  if (outline.faq?.length) {
    lines.push(`## ${f.faq}`, "");
    outline.faq.forEach((item, i) => {
      lines.push(`${i + 1}. **${item.question}**`);
      if (!blank(item.answerDirection)) lines.push(`   ${item.answerDirection}`);
    });
    lines.push("");
  }

  if (!blank(outline.closingNote)) {
    lines.push(`## ${f.writerNote}`, "", outline.closingNote, "");
  }

  return tidy(lines);
}

/** Brief, outline and content in one document, for pasting a whole job somewhere. */
export function bundleToMarkdown(parts: {
  heading: string;
  meta: [string, string][];
  brief?: string;
  outline?: string;
  content?: string;
  contentLabel: string;
}): string {
  const lines: string[] = [`# ${parts.heading}`, ""];
  if (parts.meta.length) {
    for (const [k, v] of parts.meta) lines.push(`**${k}:** ${v}`);
    lines.push("");
  }
  if (parts.brief) lines.push(parts.brief, "");
  if (parts.outline) lines.push(parts.outline, "");
  if (parts.content) lines.push(`## ${parts.contentLabel}`, "", parts.content, "");
  return tidy(lines);
}

function tidy(lines: string[]): string {
  return lines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
