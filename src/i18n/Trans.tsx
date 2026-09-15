"use client";

import { Fragment, type ReactNode } from "react";

/**
 * Renders a sentence that contains a link or another element.
 *
 * The message stays one string with named slots, so a translator can move the
 * link wherever the grammar of their language wants it. Splitting a sentence
 * into "before", "link" and "after" keys is what makes translated interfaces
 * read like machine output.
 */
export function Trans({ text, slots }: { text: string; slots: Record<string, ReactNode> }) {
  const parts = text.split(/(\{\w+\})/g);
  return (
    <>
      {parts.map((part, index) => {
        const match = part.match(/^\{(\w+)\}$/);
        if (match && match[1] in slots) {
          return <Fragment key={index}>{slots[match[1]]}</Fragment>;
        }
        return <Fragment key={index}>{part}</Fragment>;
      })}
    </>
  );
}
