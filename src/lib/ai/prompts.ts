import fs from "node:fs/promises";
import path from "node:path";

const PROMPT_DIR = path.join(process.cwd(), "prompts");
const cache = new Map<string, string>();

export async function loadPrompt(name: string): Promise<string> {
  const cached = cache.get(name);
  if (cached && process.env.NODE_ENV === "production") return cached;
  const text = await fs.readFile(path.join(PROMPT_DIR, name), "utf8");
  cache.set(name, text);
  return text;
}

/** Replaces {{token}} placeholders. Missing keys become empty strings. */
export function render(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
    vars[key] === undefined || vars[key] === null ? "" : String(vars[key]),
  );
}
