import { describe, expect, it } from "vitest";
import { DEPTHS, depthRuns, getDepth } from "@/lib/catalog";

describe("generation depth", () => {
  it("offers the four levels in increasing order of work", () => {
    expect(DEPTHS.map((d) => d.value)).toEqual(["brief", "outline", "draft", "full"]);
    for (let i = 1; i < DEPTHS.length; i++) {
      expect(DEPTHS[i].steps.length).toBeGreaterThan(DEPTHS[i - 1].steps.length);
    }
  });

  it("always starts from the combined competitor analysis", () => {
    for (const depth of DEPTHS) expect(depth.steps[0]).toBe("aggregate");
  });

  it("stops after the brief when only a brief is requested", () => {
    expect(depthRuns("brief", "brief")).toBe(true);
    expect(depthRuns("brief", "outline")).toBe(false);
    expect(depthRuns("brief", "draft")).toBe(false);
    expect(depthRuns("brief", "qa")).toBe(false);
  });

  it("stops after the outline when the draft is not wanted", () => {
    expect(depthRuns("outline", "outline")).toBe(true);
    expect(depthRuns("outline", "draft")).toBe(false);
  });

  it("writes the draft but skips the audit at draft depth", () => {
    expect(depthRuns("draft", "draft")).toBe(true);
    expect(depthRuns("draft", "qa")).toBe(false);
  });

  it("runs every step at full depth", () => {
    for (const step of ["aggregate", "brief", "outline", "draft", "qa"]) {
      expect(depthRuns("full", step)).toBe(true);
    }
  });

  it("falls back to the full run for an unknown value", () => {
    expect(getDepth("nonsense").value).toBe("full");
  });
});
