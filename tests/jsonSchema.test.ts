import { describe, expect, it } from "vitest";
import * as z from "zod/v4";
import { strictifyJsonSchema, toStrictJsonSchema } from "@/lib/ai/providers/openai";

describe("strictifyJsonSchema", () => {
  it("marks every property required and forbids extra keys", () => {
    const out = strictifyJsonSchema({
      type: "object",
      properties: { a: { type: "string" }, b: { type: "number" } },
      required: ["a"],
    }) as Record<string, unknown>;

    expect(out.required).toEqual(["a", "b"]);
    expect(out.additionalProperties).toBe(false);
  });

  it("strips the keywords that break strict mode", () => {
    const out = strictifyJsonSchema({
      $schema: "https://json-schema.org/draft/2020-12/schema",
      type: "object",
      properties: { tags: { type: "array", default: [], items: { type: "string" } } },
    }) as Record<string, unknown>;

    expect(out.$schema).toBeUndefined();
    expect(
      (out.properties as Record<string, Record<string, unknown>>).tags.default,
    ).toBeUndefined();
  });

  it("recurses into nested objects and array items", () => {
    const out = toStrictJsonSchema(
      z.object({
        faq: z
          .array(z.object({ question: z.string(), answer: z.string().default("") }))
          .default([]),
      }),
    );

    const items = (out.properties as Record<string, Record<string, unknown>>).faq.items as Record<
      string,
      unknown
    >;
    expect(items.required).toEqual(["question", "answer"]);
    expect(items.additionalProperties).toBe(false);
    expect(out.required).toEqual(["faq"]);
  });

  it("leaves primitives untouched", () => {
    expect(strictifyJsonSchema({ type: "string", minLength: 2 })).toEqual({
      type: "string",
      minLength: 2,
    });
    expect(strictifyJsonSchema(null)).toBeNull();
    expect(strictifyJsonSchema("plain")).toBe("plain");
  });

  it("produces a schema a Zod object still validates against", () => {
    const schema = z.object({ topic: z.string(), tags: z.array(z.string()).default([]) });
    const json = toStrictJsonSchema(schema);
    expect(json.required).toEqual(["topic", "tags"]);
    expect(schema.safeParse({ topic: "x", tags: ["a"] }).success).toBe(true);
  });
});
