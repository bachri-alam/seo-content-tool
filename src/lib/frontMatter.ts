export interface ParsedDocument {
  meta: Record<string, string>;
  body: string;
}

const KNOWN_KEYS = new Set([
  "title",
  "meta_title",
  "metatitle",
  "meta_description",
  "metadescription",
  "description",
  "slug",
  "schema",
  "keywords",
  "author",
  "date",
]);

function parsePairs(block: string): Record<string, string> {
  const meta: Record<string, string> = {};
  for (const line of block.split(/\r?\n/)) {
    const match = line.match(/^\s*([\w-]+)\s*:\s*(.*)$/);
    if (match) meta[match[1]] = match[2].replace(/^["']|["']$/g, "").trim();
  }
  return meta;
}

/**
 * Splits a leading metadata block off a generated document.
 *
 * Models are asked for YAML front matter between `---` fences, but not every
 * model emits the opening fence, some start straight at `title:`. Both shapes
 * are accepted; a bare block only counts when its first lines are recognisable
 * front-matter keys, so an article opening with a colon is never eaten.
 */
export function splitFrontMatter(markdown: string): ParsedDocument {
  const fenced = markdown.match(/^\s*---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (fenced) {
    return { meta: parsePairs(fenced[1]), body: markdown.slice(fenced[0].length) };
  }

  // Unfenced block: consecutive `key: value` lines at the very top.
  const lines = markdown.split(/\r?\n/);
  let end = 0;
  const collected: string[] = [];
  while (end < lines.length) {
    const line = lines[end];
    if (line.trim() === "") {
      if (collected.length) break;
      end += 1;
      continue;
    }
    const match = line.match(/^\s*([\w-]+)\s*:\s*(.+)$/);
    if (!match || !KNOWN_KEYS.has(match[1].toLowerCase())) break;
    collected.push(line);
    end += 1;
  }

  // Require at least two recognised keys before treating this as metadata.
  if (collected.length < 2) return { meta: {}, body: markdown };

  // A trailing `---` closer may still be present without the opener.
  let bodyStart = end;
  while (bodyStart < lines.length && lines[bodyStart].trim() === "") bodyStart += 1;
  if (lines[bodyStart]?.trim() === "---") bodyStart += 1;

  return { meta: parsePairs(collected.join("\n")), body: lines.slice(bodyStart).join("\n") };
}
