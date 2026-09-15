import { marked } from "marked";
import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";

/** Markdown to HTML, for loading a document into the editor. */
export function markdownToHtml(markdown: string): string {
  return marked.parse(markdown, { async: false, gfm: true, breaks: false }) as string;
}

let turndown: TurndownService | null = null;

function service(): TurndownService {
  if (turndown) return turndown;
  turndown = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    bulletListMarker: "-",
    emDelimiter: "*",
  });
  // Core turndown drops tables and strikethrough; the GFM plugin keeps them.
  turndown.use(gfm);
  return turndown;
}

/** HTML back to Markdown, for saving what the editor produced. */
export function htmlToMarkdown(html: string): string {
  return (
    service()
      .turndown(html)
      // Turndown pads list markers with extra spaces. Collapse them so a saved
      // file matches what the models write and stays readable in a diff.
      .replace(/^(\s*)([-*+])[ \t]{2,}/gm, "$1$2 ")
      .replace(/^(\s*)(\d+\.)[ \t]{2,}/gm, "$1$2 ")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}

/** Rebuilds a document from edited front matter fields and an edited body. */
export function composeDocument(meta: Record<string, string>, body: string): string {
  const keys = Object.keys(meta).filter((k) => meta[k]?.trim());
  if (!keys.length) return body.trim();
  const lines = keys.map((key) => `${key}: ${meta[key].trim()}`);
  return `---\n${lines.join("\n")}\n---\n\n${body.trim()}\n`;
}
