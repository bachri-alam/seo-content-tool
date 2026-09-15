import { describe, expect, it } from "vitest";
import { tutorialEn } from "@/content/tutorial/en";
import { tutorialId } from "@/content/tutorial/id";
import type { Block, TutorialContent } from "@/content/tutorial/types";

const LANGUAGES: [string, TutorialContent][] = [
  ["en", tutorialEn],
  ["id", tutorialId],
];

function allText(content: TutorialContent): string[] {
  const out: string[] = [content.title, content.intro, content.contentsLabel];
  for (const section of content.sections) {
    out.push(section.title);
    for (const block of section.blocks) out.push(...textOf(block));
  }
  return out;
}

function textOf(block: Block): string[] {
  switch (block.kind) {
    case "p":
      return [block.text, ...Object.values(block.links ?? {}).map((l) => l.label)];
    case "steps":
    case "bullets":
      return block.items;
    case "table":
      return [...block.head, ...block.rows.flat()];
    case "note":
      return [block.text];
    case "video":
      return [block.title, block.note, block.action];
    case "definitions":
      return block.items.flatMap((i) => [i.term, i.detail]);
  }
}

describe("tutorial content", () => {
  it("declares the same sections in the same order in both languages", () => {
    expect(tutorialId.sections.map((s) => s.id)).toEqual(tutorialEn.sections.map((s) => s.id));
  });

  it("uses the same block shapes in both languages", () => {
    for (let i = 0; i < tutorialEn.sections.length; i++) {
      const enKinds = tutorialEn.sections[i].blocks.map((b) => b.kind);
      const idKinds = tutorialId.sections[i].blocks.map((b) => b.kind);
      expect(idKinds, tutorialEn.sections[i].id).toEqual(enKinds);
    }
  });

  it("gives every section a title and at least one block", () => {
    for (const [name, content] of LANGUAGES) {
      for (const section of content.sections) {
        expect(section.title.trim(), `${name} ${section.id}`).not.toBe("");
        expect(section.blocks.length, `${name} ${section.id}`).toBeGreaterThan(0);
      }
    }
  });

  it("uses no em dash or en dash anywhere", () => {
    for (const [name, content] of LANGUAGES) {
      const offenders = allText(content).filter((s) => s.includes("—") || s.includes("–"));
      expect(offenders, `${name}: ${offenders.join(" | ")}`).toEqual([]);
    }
  });

  it("covers the steps somebody actually gets stuck on", () => {
    for (const [name, content] of LANGUAGES) {
      const ids = content.sections.map((s) => s.id);
      for (const required of [
        "serper-key",
        "nvidia-key",
        "paste-keys",
        "reading-the-score",
        "troubleshooting",
      ]) {
        expect(ids, name).toContain(required);
      }
    }
  });

  it("links to the real sign up pages and the video", () => {
    for (const [name, content] of LANGUAGES) {
      const joined = JSON.stringify(content);
      expect(joined, name).toContain("serper.dev");
      expect(joined, name).toContain("build.nvidia.com");
      expect(joined, name).toContain("youtube.com/watch?v=_WwNcwrp8sM");
    }
  });

  it("keeps every table rectangular", () => {
    for (const [name, content] of LANGUAGES) {
      for (const section of content.sections) {
        for (const block of section.blocks) {
          if (block.kind !== "table") continue;
          for (const row of block.rows) {
            expect(row.length, `${name} ${section.id}`).toBe(block.head.length);
          }
        }
      }
    }
  });
});
