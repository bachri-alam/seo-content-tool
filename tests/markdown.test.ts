// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { composeDocument, htmlToMarkdown, markdownToHtml } from "@/lib/markdown";

describe("markdown round trip", () => {
  it("keeps headings, emphasis and lists", () => {
    const source = "## Section\n\nSome **bold** text.\n\n- one\n- two";
    const back = htmlToMarkdown(markdownToHtml(source));
    expect(back).toContain("## Section");
    expect(back).toContain("**bold**");
    expect(back).toContain("- one");
    expect(back).toContain("- two");
  });

  it("keeps tables, which plain turndown would drop", () => {
    const source = "| Place | Price |\n| --- | --- |\n| Anyer | 15000 |";
    const back = htmlToMarkdown(markdownToHtml(source));
    expect(back).toContain("Place");
    expect(back).toContain("Anyer");
    expect(back).toContain("|");
  });

  it("keeps ordered lists numbered", () => {
    const back = htmlToMarkdown(markdownToHtml("1. first\n2. second"));
    expect(back).toContain("1. first");
    expect(back).toContain("2. second");
  });

  it("normalises the padding turndown adds after a list marker", () => {
    const back = htmlToMarkdown(markdownToHtml("- one\n- two"));
    expect(back).not.toMatch(/^-\s{2,}/m);
  });
});

describe("composeDocument", () => {
  it("writes front matter with both fences", () => {
    const doc = composeDocument({ title: "A", slug: "a" }, "# A\n\nBody.");
    expect(doc.startsWith("---\n")).toBe(true);
    expect(doc.split("---").length).toBe(3);
    expect(doc).toContain("title: A");
    expect(doc.trimEnd().endsWith("Body.")).toBe(true);
  });

  it("skips the block when no metadata was kept", () => {
    expect(composeDocument({ title: "  " }, "# A")).toBe("# A");
  });
});
