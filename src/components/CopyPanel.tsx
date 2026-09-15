"use client";

import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { useI18n } from "@/i18n/provider";
import { markdownToHtml } from "@/lib/markdown";

/**
 * The prominent copy control for a whole artifact.
 *
 * It sits on its own strip rather than joining the row of small buttons, so it
 * reads as the obvious action by size rather than by colour, and Save stays the
 * primary action of the editor underneath.
 */
export function CopyPanel({
  title,
  markdown,
  buttonLabel,
}: {
  title: string;
  markdown: string;
  buttonLabel: string;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  return (
    <div className="card-sunken flex flex-wrap items-center justify-between gap-3 p-4">
      <span className="min-w-0">
        <span className="block text-[14px] font-medium">{title}</span>
        <span className="hint mt-1 block">{copied ? t.copy.copiedNote : t.copy.note}</span>
      </span>
      <CopyButton
        text={markdown}
        html={markdownToHtml(markdown)}
        label={buttonLabel}
        className="btn btn-primary"
        onCopied={() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      />
    </div>
  );
}
