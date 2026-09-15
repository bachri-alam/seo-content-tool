import { describe, expect, it } from "vitest";
import { heuristicClassify } from "@/lib/ai/classify";
import { extractJson, rejectsSamplingParams } from "@/lib/ai/client";
import type { ScrapedPage, SerpResult } from "@/lib/types";

function result(url: string, title = ""): SerpResult {
  return {
    rank: 1,
    url,
    title,
    domain: new URL(url).hostname.replace(/^www\./, ""),
    snippet: "",
    isOrganic: true,
  };
}

function page(extra: Partial<ScrapedPage> = {}): ScrapedPage {
  return {
    rank: 1,
    url: "https://example.com",
    domain: "example.com",
    ok: true,
    scrapedAt: new Date().toISOString(),
    ...extra,
  };
}

describe("heuristicClassify", () => {
  it("detects video platforms from the domain", () => {
    expect(heuristicClassify(result("https://www.youtube.com/watch?v=abc")).contentType).toBe(
      "video",
    );
  });

  it("detects forums and Q&A communities", () => {
    expect(
      heuristicClassify(result("https://www.reddit.com/r/indonesia/comments/x")).contentType,
    ).toBe("forum");
    expect(heuristicClassify(result("https://www.quora.com/What-is-x")).contentType).toBe(
      "qa_community",
    );
  });

  it("detects travel directories", () => {
    expect(heuristicClassify(result("https://www.tripadvisor.com/Attractions-x")).contentType).toBe(
      "directory",
    );
  });

  it("treats a bare root URL as a homepage", () => {
    expect(heuristicClassify(result("https://someshop.co.id/")).contentType).toBe("homepage");
  });

  it("uses schema.org markup when present", () => {
    const classified = heuristicClassify(
      result("https://blog.example.com/some-post"),
      page({ schemaTypes: ["HowTo"], wordCount: 1200 }),
    );
    expect(classified.contentType).toBe("how_to");
  });

  it("reads listicle intent from the title", () => {
    const classified = heuristicClassify(
      result("https://travel.example.com/wisata", "7 Destinasi Wisata Dekat Pantai Carita"),
    );
    expect(classified.contentType).toBe("listicle");
  });

  it("always returns a confidence between 0 and 1", () => {
    const classified = heuristicClassify(result("https://example.com/some/deep/path"));
    expect(classified.confidence).toBeGreaterThan(0);
    expect(classified.confidence).toBeLessThanOrEqual(1);
  });
});

describe("extractJson", () => {
  it("passes through clean JSON", () => {
    expect(JSON.parse(extractJson('{"a":1}'))).toEqual({ a: 1 });
  });

  it("strips markdown code fences", () => {
    expect(JSON.parse(extractJson('```json\n{"a":1}\n```'))).toEqual({ a: 1 });
  });

  it("ignores prose before and after the object", () => {
    expect(JSON.parse(extractJson('Sure! Here it is:\n{"a":[1,2]}\nHope that helps.'))).toEqual({
      a: [1, 2],
    });
  });

  it("does not stop at a brace inside a string", () => {
    const raw = '{"note":"use } carefully","ok":true}';
    expect(JSON.parse(extractJson(raw))).toEqual({ note: "use } carefully", ok: true });
  });

  it("handles escaped quotes inside strings", () => {
    const raw = '{"note":"he said \\"hi\\" }","ok":true}';
    expect(JSON.parse(extractJson(raw))).toEqual({ note: 'he said "hi" }', ok: true });
  });

  it("extracts a top-level array", () => {
    expect(JSON.parse(extractJson('[{"a":1},{"b":2}]'))).toEqual([{ a: 1 }, { b: 2 }]);
  });
});

describe("rejectsSamplingParams", () => {
  it("flags the Claude 5 family, which 400s on temperature and prefill", () => {
    for (const model of [
      "claude-opus-5",
      "claude-sonnet-5",
      "claude-fable-5",
      "claude-fable-5-1",
      "claude-mythos-5-1",
      "claude-opus-4-7",
      "claude-opus-4-8",
    ]) {
      expect(rejectsSamplingParams(model)).toBe(true);
    }
  });

  it("still allows sampling on models that accept it", () => {
    for (const model of [
      "claude-haiku-4-5-20251001",
      "claude-haiku-4-5",
      "claude-opus-4-6",
      "claude-sonnet-4-6",
      "claude-sonnet-4-5",
    ]) {
      expect(rejectsSamplingParams(model)).toBe(false);
    }
  });
});
