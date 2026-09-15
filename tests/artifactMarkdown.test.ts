import { describe, expect, it } from "vitest";
import { briefToMarkdown, bundleToMarkdown, outlineToMarkdown } from "@/lib/artifactMarkdown";
import type { BriefLabels, OutlineLabels } from "@/lib/artifactMarkdown";
import type { ContentOutline, SeoBrief } from "@/lib/types";

const briefLabels: BriefLabels = {
  title: "SEO brief",
  sections: {
    positioning: "Positioning",
    titles: "Titles and descriptions",
    intent: "Intent and audience",
    coverage: "Coverage and gaps",
    structure: "Structure",
  },
  fields: {
    topic: "Topic",
    intro: "Intro direction",
    mainKeyword: "Main keyword",
    slug: "Slug",
    contentAngle: "Content angle",
    relatedKeywords: "Related keywords",
    metaTitleOptions: "Meta title options",
    metaDescriptionOptions: "Meta description options",
    h1Options: "H1 options",
    searchIntent: "Search intent",
    userIntent: "User intent",
    painPoints: "Pain points",
    solutions: "Solutions",
    semanticQueries: "Semantic queries",
    entityQueries: "Entity queries",
    contentGaps: "Content gaps",
    competitorGaps: "Competitor gaps",
    keywordCoverage: "Keyword coverage",
    contentFormat: "Content format",
    headingSkeleton: "Heading skeleton",
    faq: "FAQ",
  },
  tableHeads: { term: "Term", where: "Where it should appear" },
};

const outlineLabels: OutlineLabels = {
  title: "Content outline",
  fields: {
    title: "Title",
    h1: "H1",
    metaTitle: "Meta title",
    metaDescription: "Meta description",
    slug: "Slug",
    purpose: "Purpose",
    entities: "Entities",
    questionsAnswered: "Questions answered",
    faq: "FAQ",
    writerNote: "Note for the writer",
  },
  tableHeads: { field: "Field", value: "Value" },
  sectionLabel: (i) => `${i}.`,
  aboutWords: (w) => `about ${w} words`,
  headingLevel: (l) => `H${l}`,
};

const emptyBrief: SeoBrief = {
  topic: "",
  introSuggestion: "",
  mainKeyword: "",
  relatedKeywords: [],
  metaTitleSuggestions: [],
  metaDescriptionSuggestions: [],
  h1Suggestions: [],
  slugSuggestion: "",
  painPoints: [],
  solutions: [],
  searchIntent: "",
  userIntent: "",
  contentAngle: "",
  semanticQueries: [],
  entityQueries: [],
  contentGap: [],
  competitorGap: [],
  keywordCoverage: [],
  contentFormat: "",
  headingFormat: [],
  faq: [],
};

const fullBrief: SeoBrief = {
  ...emptyBrief,
  topic: "Beaches near Carita",
  mainKeyword: "wisata dekat pantai carita",
  slugSuggestion: "wisata-dekat-pantai-carita",
  relatedKeywords: ["pantai anyer", "tanjung lesung"],
  metaTitleSuggestions: ["First option", "Second option"],
  h1Suggestions: ["The H1"],
  painPoints: ["Prices are unclear"],
  keywordCoverage: [{ term: "pantai carita", note: "H1 and first paragraph" }],
  faq: [{ question: "How far from Jakarta?", answerDirection: "Give the drive time." }],
};

const outline: ContentOutline = {
  title: "Seven beaches",
  h1: "Seven beaches near Carita",
  metaTitle: "Seven beaches near Carita",
  metaDescription: "A guide.",
  slug: "seven-beaches",
  estimatedWordCount: 1500,
  sections: [
    {
      heading: "Why Carita",
      level: 2,
      purpose: "Set the scene",
      keyPoints: ["Drive time", "Best months"],
      entities: ["Carita", "Anyer"],
      queries: ["how far is carita"],
      recommendedWords: 200,
    },
    {
      heading: "A deeper point",
      level: 3,
      purpose: "",
      keyPoints: [],
      entities: [],
      queries: [],
      recommendedWords: 120,
    },
  ],
  faq: [{ question: "Is it crowded?", answerDirection: "Say when." }],
  closingNote: "Keep it practical.",
};

describe("briefToMarkdown", () => {
  const md = briefToMarkdown(fullBrief, briefLabels);

  it("starts with one H1 naming the artifact and the keyword", () => {
    expect(md.split("\n")[0]).toBe("# SEO brief: wisata dekat pantai carita");
  });

  it("groups the fields under the same sections the editor shows", () => {
    for (const heading of Object.values(briefLabels.sections)) {
      expect(md).toContain(`## ${heading}`);
    }
  });

  it("numbers ranked options and bullets unordered ones", () => {
    expect(md).toContain("1. First option");
    expect(md).toContain("2. Second option");
    expect(md).toContain("- pantai anyer");
  });

  it("renders keyword coverage as a real table", () => {
    expect(md).toContain("| Term | Where it should appear |");
    expect(md).toContain("| --- | --- |");
    expect(md).toContain("| pantai carita | H1 and first paragraph |");
  });

  it("writes the FAQ as a numbered question with its direction beneath", () => {
    expect(md).toContain("1. **How far from Jakarta?**");
    expect(md).toContain("   Give the drive time.");
  });

  it("leaves out fields that are empty rather than printing a dash", () => {
    expect(md).not.toContain("Solutions");
    expect(md).not.toContain("Entity queries");
    expect(md).not.toMatch(/^-$/m);
  });

  it("produces only headings for an entirely empty brief", () => {
    const empty = briefToMarkdown(emptyBrief, briefLabels);
    expect(empty).not.toContain("**Topic**");
    expect(empty.split("\n").filter((l) => l.startsWith("- "))).toEqual([]);
  });

  it("escapes a pipe so it cannot break the table", () => {
    const risky = briefToMarkdown(
      { ...fullBrief, keywordCoverage: [{ term: "a|b", note: "c|d" }] },
      briefLabels,
    );
    expect(risky).toContain("| a\\|b | c\\|d |");
  });

  it("uses no em dash", () => {
    expect(md).not.toContain("—");
  });
});

describe("outlineToMarkdown", () => {
  const md = outlineToMarkdown(outline, outlineLabels);

  it("does not impersonate the article it describes", () => {
    // Every section is a level two heading; the intended depth is written out.
    expect(md).toContain("## 1. Why Carita (H2, about 200 words)");
    expect(md).toContain("## 2. A deeper point (H3, about 120 words)");
    expect(md).not.toMatch(/^#### /m);
  });

  it("puts the page metadata in a table", () => {
    expect(md).toContain("| Field | Value |");
    expect(md).toContain("| H1 | Seven beaches near Carita |");
  });

  it("writes entities and questions as comma separated lines, not pipes", () => {
    expect(md).toContain("Entities: Carita, Anyer");
    expect(md).toContain("Questions answered: how far is carita");
    expect(md).not.toContain("how far is carita |");
  });

  it("omits purpose, points, entities and questions when a section has none", () => {
    const second = md.slice(md.indexOf("## 2."));
    expect(second).not.toContain("Purpose:");
    expect(second).not.toContain("Entities:");
  });

  it("keeps the FAQ and the closing note", () => {
    expect(md).toContain("## FAQ");
    expect(md).toContain("1. **Is it crowded?**");
    expect(md).toContain("## Note for the writer");
    expect(md).toContain("Keep it practical.");
  });

  it("uses no em dash", () => {
    expect(md).not.toContain("—");
  });
});

describe("bundleToMarkdown", () => {
  it("joins the parts under one heading and skips what is missing", () => {
    const md = bundleToMarkdown({
      heading: "wisata dekat pantai carita",
      meta: [["Country", "Indonesia"]],
      brief: "# SEO brief: x",
      content: "# The article",
      contentLabel: "Final content",
    });
    expect(md.startsWith("# wisata dekat pantai carita")).toBe(true);
    expect(md).toContain("**Country:** Indonesia");
    expect(md).toContain("# SEO brief: x");
    expect(md).toContain("## Final content");
    expect(md).not.toContain("undefined");
  });

  it("never leaves three blank lines in a row", () => {
    const md = bundleToMarkdown({
      heading: "x",
      meta: [],
      contentLabel: "Final content",
    });
    expect(md).not.toMatch(/\n{3}/);
  });
});
