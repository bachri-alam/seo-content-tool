import { beforeEach, describe, expect, it } from "vitest";
import { safeNext } from "@/lib/auth/next";
import { clear, hit, resetAllForTests } from "@/lib/auth/rateLimit";
import { sameOrigin } from "@/lib/auth/guard";

describe("safeNext", () => {
  it("accepts a path on this site", () => {
    expect(safeNext("/jobs/abc123")).toBe("/jobs/abc123");
    expect(safeNext("/?keyword=sepatu&country=id")).toBe("/?keyword=sepatu&country=id");
    expect(safeNext(encodeURIComponent("/?keyword=a b"))).toBe("/?keyword=a b");
  });

  it("rejects anything that could leave the site", () => {
    for (const bad of [
      "//evil.com",
      "/\\evil.com",
      "https://evil.com",
      "http://evil.com",
      "javascript:alert(1)",
      "mailto:a@b.c",
      "evil.com",
      "",
      null,
      undefined,
    ]) {
      expect(safeNext(bad)).toBeNull();
    }
  });

  it("rejects an encoded protocol relative target", () => {
    expect(safeNext("%2F%2Fevil.com")).toBeNull();
  });

  it("rejects a control character used to smuggle a second line", () => {
    expect(safeNext("/ok%0d%0aLocation:%20https://evil.com")).toBeNull();
  });
});

describe("rate limiting", () => {
  beforeEach(() => resetAllForTests());

  it("allows up to the limit then blocks", () => {
    for (let i = 0; i < 3; i++) expect(hit("a", 3, 60_000).ok).toBe(true);
    const blocked = hit("a", 3, 60_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("keeps separate counts per key", () => {
    for (let i = 0; i < 3; i++) hit("a", 3, 60_000);
    expect(hit("b", 3, 60_000).ok).toBe(true);
  });

  it("forgets a key once it is cleared", () => {
    for (let i = 0; i < 3; i++) hit("a", 3, 60_000);
    expect(hit("a", 3, 60_000).ok).toBe(false);
    clear("a");
    expect(hit("a", 3, 60_000).ok).toBe(true);
  });
});

describe("sameOrigin", () => {
  const make = (method: string, origin?: string) =>
    new Request("https://tool.example.com/api/jobs", {
      method,
      headers: origin ? { origin } : {},
    });

  it("always allows reads", () => {
    expect(sameOrigin(make("GET", "https://evil.com"))).toBe(true);
  });

  it("allows a write from this site", () => {
    expect(sameOrigin(make("POST", "https://tool.example.com"))).toBe(true);
  });

  it("rejects a write from another site", () => {
    expect(sameOrigin(make("POST", "https://evil.com"))).toBe(false);
  });

  it("allows a write with no origin header", () => {
    expect(sameOrigin(make("POST"))).toBe(true);
  });
});
