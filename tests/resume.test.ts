import { describe, expect, it } from "vitest";
import { planGeneration } from "@/lib/pipeline";

const none = { aggregate: false, brief: false, outline: false, draft: false, qa: false };
const throughBrief = { ...none, aggregate: true, brief: true };
const throughOutline = { ...throughBrief, outline: true };
const everything = { aggregate: true, brief: true, outline: true, draft: true, qa: true };

describe("planGeneration", () => {
  it("runs every requested stage on a fresh job", () => {
    expect(planGeneration("full", none)).toEqual({
      aggregate: "run",
      brief: "run",
      outline: "run",
      draft: "run",
      qa: "run",
    });
  });

  it("keeps the brief and only adds the outline when continuing", () => {
    expect(planGeneration("outline", throughBrief)).toEqual({
      aggregate: "keep",
      brief: "keep",
      outline: "run",
      draft: "skip",
      qa: "skip",
    });
  });

  it("keeps everything already made when going from outline to full", () => {
    expect(planGeneration("full", throughOutline)).toEqual({
      aggregate: "keep",
      brief: "keep",
      outline: "keep",
      draft: "run",
      qa: "run",
    });
  });

  it("does no work when the requested depth is already satisfied", () => {
    const plan = planGeneration("brief", throughBrief);
    expect(Object.values(plan)).not.toContain("run");
  });

  it("rewrites the named stage and everything built on top of it", () => {
    expect(planGeneration("full", everything, "brief")).toEqual({
      aggregate: "keep",
      brief: "run",
      outline: "run",
      draft: "run",
      qa: "run",
    });
  });

  it("can rewrite only the audit without touching the draft", () => {
    expect(planGeneration("full", everything, "qa")).toEqual({
      aggregate: "keep",
      brief: "keep",
      outline: "keep",
      draft: "keep",
      qa: "run",
    });
  });

  it("never runs a stage outside the requested depth, even when restarting", () => {
    const plan = planGeneration("brief", everything, "aggregate");
    expect(plan.outline).toBe("skip");
    expect(plan.draft).toBe("skip");
    expect(plan.qa).toBe("skip");
  });
});
