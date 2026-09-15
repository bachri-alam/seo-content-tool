import { describe, expect, it } from "vitest";
import { en } from "@/i18n/messages/en";
import { id } from "@/i18n/messages/id";
import { CONTENT_TYPES, COUNTRIES, DEPTHS, INTERNAL_TYPE_LABELS, LANGUAGES } from "@/lib/catalog";

type Node = Record<string, unknown>;

function walk(value: unknown, path: string[], out: Map<string, string>): void {
  if (value === null || value === undefined) return;
  if (typeof value === "string") {
    out.set(path.join("."), "string");
    return;
  }
  if (typeof value === "function") {
    out.set(path.join("."), "function");
    return;
  }
  if (typeof value === "object") {
    for (const [key, child] of Object.entries(value as Node)) {
      walk(child, [...path, key], out);
    }
  }
}

function leaves(dict: unknown): Map<string, string> {
  const out = new Map<string, string>();
  walk(dict, [], out);
  return out;
}

function strings(dict: unknown, path: string[] = [], out: string[] = []): string[] {
  if (typeof dict === "string") {
    out.push(dict);
    return out;
  }
  if (dict && typeof dict === "object") {
    for (const child of Object.values(dict as Node)) strings(child, path, out);
  }
  return out;
}

describe("dictionaries", () => {
  const enLeaves = leaves(en);
  const idLeaves = leaves(id);

  it("has the same keys in both languages", () => {
    const missingInId = [...enLeaves.keys()].filter((k) => !idLeaves.has(k));
    const extraInId = [...idLeaves.keys()].filter((k) => !enLeaves.has(k));
    expect(missingInId).toEqual([]);
    expect(extraInId).toEqual([]);
  });

  it("uses the same kind of value for each key", () => {
    const mismatched = [...enLeaves.entries()]
      .filter(([key, kind]) => idLeaves.get(key) !== kind)
      .map(([key]) => key);
    expect(mismatched).toEqual([]);
  });

  it("contains no em dash or en dash in either language", () => {
    for (const [name, dict] of [
      ["en", en],
      ["id", id],
    ] as const) {
      const offenders = strings(dict).filter((s) => s.includes("—") || s.includes("–"));
      expect(offenders, `${name} has dashes: ${offenders.join(" | ")}`).toEqual([]);
    }
  });

  it("has no empty message where English has text", () => {
    const blanks = [...enLeaves.entries()]
      .filter(([, kind]) => kind === "string")
      .map(([key]) => key)
      .filter((key) => {
        const value = key.split(".").reduce<unknown>((acc, part) => (acc as Node)?.[part], id);
        // Notes are allowed to be empty in both languages.
        const enValue = key.split(".").reduce<unknown>((acc, part) => (acc as Node)?.[part], en);
        return enValue !== "" && value === "";
      });
    expect(blanks).toEqual([]);
  });

  it("covers every catalog entry in both languages", () => {
    for (const dict of [en, id]) {
      for (const c of COUNTRIES) expect(dict.catalog.country[c.code], c.code).toBeTruthy();
      for (const l of LANGUAGES) expect(dict.catalog.language[l.code], l.code).toBeTruthy();
      for (const c of CONTENT_TYPES) {
        expect(dict.catalog.contentType[c.value]?.label, c.value).toBeTruthy();
        expect(dict.catalog.contentType[c.value]?.description, c.value).toBeTruthy();
      }
      for (const d of DEPTHS) {
        expect(dict.catalog.depth[d.value]?.label, d.value).toBeTruthy();
        expect(dict.catalog.depth[d.value]?.description, d.value).toBeTruthy();
      }
      for (const key of Object.keys(INTERNAL_TYPE_LABELS)) {
        expect(dict.catalog.internalType[key as keyof typeof INTERNAL_TYPE_LABELS], key).toBeTruthy();
      }
    }
  });

  it("keeps the terms Indonesian SEO people use in English", () => {
    const joined = strings(id).join(" ");
    for (const term of ["keyword", "search intent", "meta title", "slug", "outline", "brief", "draft"]) {
      expect(joined.toLowerCase(), term).toContain(term);
    }
  });
});
