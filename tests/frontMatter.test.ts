import { describe, expect, it } from "vitest";
import { splitFrontMatter } from "@/lib/frontMatter";

describe("splitFrontMatter", () => {
  it("parses a properly fenced block", () => {
    const { meta, body } = splitFrontMatter(
      `---\ntitle: "My Title"\nslug: my-title\n---\n\n# Heading\n\nText.`,
    );
    expect(meta.title).toBe("My Title");
    expect(meta.slug).toBe("my-title");
    expect(body.trim().startsWith("# Heading")).toBe(true);
  });

  it("accepts a block whose opening fence the model omitted", () => {
    const { meta, body } = splitFrontMatter(
      `title: Cara Memilih Sepatu Lari\nmeta_title: Cara Memilih Sepatu Lari 2025\nslug: cara-memilih-sepatu-lari\n\n# Cara Memilih Sepatu Lari\n\nIsi artikel.`,
    );
    expect(meta.title).toBe("Cara Memilih Sepatu Lari");
    expect(meta.slug).toBe("cara-memilih-sepatu-lari");
    expect(body.trim().startsWith("# Cara Memilih")).toBe(true);
  });

  it("consumes a stray closing fence left behind by the model", () => {
    const { body } = splitFrontMatter(`title: A\nslug: a\n---\n\n# Real heading`);
    expect(body.trim()).toBe("# Real heading");
  });

  it("does not eat prose that merely contains a colon", () => {
    const doc = `Catatan: artikel ini panjang.\n\n# Judul`;
    const { meta, body } = splitFrontMatter(doc);
    expect(meta).toEqual({});
    expect(body).toBe(doc);
  });

  it("needs at least two recognised keys", () => {
    const doc = `title: Only one key here\n\nSome body text.`;
    expect(splitFrontMatter(doc).meta).toEqual({});
  });

  it("leaves a document with no metadata untouched", () => {
    const doc = `# Heading\n\nBody paragraph.`;
    expect(splitFrontMatter(doc)).toEqual({ meta: {}, body: doc });
  });
});
