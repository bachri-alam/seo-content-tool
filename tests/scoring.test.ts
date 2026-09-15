import { describe, expect, it } from "vitest";
import { computeContentFit, RANK_WEIGHTS, isMatch } from "@/lib/scoring/contentFit";
import type { Classification, InternalContentType, SerpResult } from "@/lib/types";

function serp(count = 10): SerpResult[] {
  return Array.from({ length: count }, (_, i) => ({
    rank: i + 1,
    title: `Result ${i + 1}`,
    url: `https://example${i + 1}.com/page`,
    domain: `example${i + 1}.com`,
    snippet: "",
    isOrganic: true as const,
  }));
}

function classify(types: InternalContentType[]): Classification[] {
  return types.map((contentType, i) => ({
    rank: i + 1,
    url: `https://example${i + 1}.com/page`,
    contentType,
    confidence: 0.9,
    reason: "test",
    source: "heuristic" as const,
  }));
}

const ALL = (t: InternalContentType, n = 10) => Array.from({ length: n }, () => t);

describe("rank weights", () => {
  it("matches the specified weight table exactly", () => {
    expect(RANK_WEIGHTS).toEqual({
      1: 20,
      2: 17.5,
      3: 15,
      4: 12.5,
      5: 10,
      6: 7.5,
      7: 6.25,
      8: 5,
      9: 3.75,
      10: 2.5,
    });
  });

  it("sums to 100 across ranks 1-10", () => {
    const total = Object.values(RANK_WEIGHTS).reduce((a, b) => a + b, 0);
    expect(total).toBe(100);
  });
});

describe("computeContentFit", () => {
  it("returns +100 when every rank matches", () => {
    const result = computeContentFit("article", classify(ALL("article")), serp());
    expect(result.score).toBe(100);
    expect(result.matchedCount).toBe(10);
    expect(result.verdict).toBe("excellent");
  });

  it("returns -100 when no rank matches", () => {
    const result = computeContentFit("article", classify(ALL("product_page")), serp());
    expect(result.score).toBe(-100);
    expect(result.matchedCount).toBe(0);
    expect(result.verdict).toBe("poor");
  });

  it("adds the rank weight on a match and subtracts it on a miss", () => {
    // ranks 1,2,3,5,7,8 are articles (+20 +17.5 +15 +10 +6.25 +5 = 73.75)
    // ranks 4,6,9,10 are not      (-12.5 -7.5 -3.75 -2.5 = -26.25)
    const types: InternalContentType[] = [
      "article",
      "article",
      "article",
      "forum",
      "article",
      "directory",
      "article",
      "article",
      "forum",
      "directory",
    ];
    const result = computeContentFit("article", classify(types), serp());
    expect(result.matchedWeight).toBe(73.75);
    expect(result.mismatchedWeight).toBe(26.25);
    expect(result.score).toBe(47.5);
  });

  it("scores the product-owner example (rank 1-5 article, 6 forum, 7-10 directory)", () => {
    const types: InternalContentType[] = [
      "article",
      "article",
      "article",
      "article",
      "article",
      "forum",
      "directory",
      "directory",
      "directory",
      "directory",
    ];
    const result = computeContentFit("article", classify(types), serp());
    // +75 for ranks 1-5, -7.5 -6.25 -5 -3.75 -2.5 = -25 for ranks 6-10
    expect(result.score).toBe(50);
  });

  it("only scores the ranks that exist", () => {
    const result = computeContentFit("article", classify(ALL("article", 5)), serp(5));
    expect(result.score).toBe(75); // 20 + 17.5 + 15 + 12.5 + 10
    expect(result.evaluatedCount).toBe(5);
  });

  it("treats an unclassified rank as a miss", () => {
    const result = computeContentFit("article", classify(ALL("article", 9)), serp(10));
    expect(result.score).toBe(97.5 - 2.5); // rank 10 unclassified -> "other" -> -2.5
  });

  it("recommends the format that scores highest on the SERP", () => {
    const types: InternalContentType[] = ALL("forum");
    const result = computeContentFit("article", classify(types), serp());
    expect(result.score).toBe(-100);
    expect(result.recommendedUserType).toBe("forum_post");
  });

  it("reports the SERP content distribution", () => {
    const types: InternalContentType[] = [
      ...ALL("article", 6),
      ...ALL("forum", 2),
      ...ALL("directory", 2),
    ];
    const result = computeContentFit("article", classify(types), serp());
    expect(result.distribution[0]).toEqual({ type: "article", count: 6, percentage: 60 });
  });
});

describe("content type families", () => {
  it("counts every editorial format as an Article match", () => {
    for (const t of [
      "article",
      "guide",
      "listicle",
      "how_to",
      "news",
      "review",
      "comparison",
    ] as InternalContentType[]) {
      expect(isMatch("article", t)).toBe(true);
    }
  });

  it("counts commercial page types as a Landing Page match", () => {
    for (const t of [
      "landing_page",
      "product_page",
      "category_page",
      "homepage",
      "tool_page",
    ] as InternalContentType[]) {
      expect(isMatch("landing_page", t)).toBe(true);
    }
    expect(isMatch("landing_page", "article")).toBe(false);
  });

  it("maps video results to the YouTube format only", () => {
    expect(isMatch("youtube", "video")).toBe(true);
    expect(isMatch("youtube", "article")).toBe(false);
  });
});
