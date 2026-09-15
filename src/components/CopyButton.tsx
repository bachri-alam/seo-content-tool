"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/provider";

/**
 * Writes two flavours to the clipboard at once when the browser allows it.
 *
 * Pasting raw Markdown into Google Docs produces literal hash characters. So
 * the Markdown goes on the clipboard as plain text and a rendered version goes
 * on as HTML. Docs and WordPress take the HTML and get real headings and
 * tables; Notion and code editors take the Markdown. Older browsers fall back
 * to plain text, and insecure contexts fall back to a hidden textarea.
 */
async function writeToClipboard(text: string, html?: string): Promise<void> {
  if (html && typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": new Blob([text], { type: "text/plain" }),
          "text/html": new Blob([html], { type: "text/html" }),
        }),
      ]);
      return;
    } catch {
      // Fall through to the simpler paths.
    }
  }

  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch {
    // The clipboard API is unavailable outside secure contexts.
  }

  const el = document.createElement("textarea");
  el.value = text;
  el.style.position = "fixed";
  el.style.opacity = "0";
  document.body.appendChild(el);
  el.select();
  document.execCommand("copy");
  document.body.removeChild(el);
}

export function CopyButton({
  text,
  html,
  label,
  className = "btn btn-secondary btn-sm",
  onCopied,
}: {
  text: string;
  html?: string;
  label?: string;
  className?: string;
  onCopied?: () => void;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  async function copy() {
    await writeToClipboard(text, html);
    setCopied(true);
    onCopied?.();
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button type="button" onClick={copy} className={className}>
      {copied ? t.common.copied : (label ?? t.common.copy)}
    </button>
  );
}
