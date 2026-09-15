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

  /**
   * Behind a proxy the request arrives on an internal address, so the check has
   * to trust the address the proxy says the browser asked for. Comparing the
   * origin against the internal URL rejected every real sign in on Railway.
   */
  const proxied = (origin: string, forwardedHost: string) =>
    new Request("http://seo-content-tool.railway.internal:3000/api/auth/signin", {
      method: "POST",
      headers: { origin, "x-forwarded-host": forwardedHost },
    });

  it("allows a write that reached the proxy on this site's address", () => {
    expect(
      sameOrigin(proxied("https://tool.up.railway.app", "tool.up.railway.app")),
    ).toBe(true);
  });

  it("still rejects another site when proxied", () => {
    expect(sameOrigin(proxied("https://evil.com", "tool.up.railway.app"))).toBe(false);
  });

  it("reads only the first entry when several proxies have appended one", () => {
    expect(
      sameOrigin(proxied("https://tool.up.railway.app", "tool.up.railway.app, internal.lb")),
    ).toBe(true);
  });

  it("falls back to the host header when nothing was forwarded", () => {
    const request = new Request("http://127.0.0.1:3000/api/auth/signin", {
      method: "POST",
      headers: { origin: "https://tool.example.com", host: "tool.example.com" },
    });
    expect(sameOrigin(request)).toBe(true);
  });
});
