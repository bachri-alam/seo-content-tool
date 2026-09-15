/**
 * The tutorial is written as data rather than as two hand written pages, so the
 * English and the Indonesian versions cannot drift apart in structure. A test
 * asserts both declare the same section ids.
 */

export interface LinkSlot {
  href: string;
  label: string;
  external?: boolean;
}

export type Block =
  | { kind: "p"; text: string; links?: Record<string, LinkSlot> }
  | { kind: "steps"; items: string[] }
  | { kind: "bullets"; items: string[] }
  | { kind: "table"; head: string[]; rows: string[][] }
  | { kind: "note"; tone: "caution" | "positive" | "critical"; text: string }
  | { kind: "video"; url: string; title: string; note: string; action: string }
  | { kind: "definitions"; items: { term: string; detail: string }[] };

export interface TutorialSection {
  id: string;
  title: string;
  blocks: Block[];
}

export interface TutorialContent {
  title: string;
  intro: string;
  contentsLabel: string;
  sections: TutorialSection[];
}
