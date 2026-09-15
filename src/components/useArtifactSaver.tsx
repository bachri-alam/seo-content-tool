"use client";

import { useCallback, useState } from "react";
import { useI18n } from "@/i18n/provider";

export type SaveState =
  | { kind: "clean" }
  | { kind: "dirty" }
  | { kind: "saving" }
  | { kind: "saved"; at: string }
  | { kind: "error"; message: string };

export function useArtifactSaver(jobId: string, onSaved?: () => void) {
  const [state, setState] = useState<SaveState>({ kind: "clean" });

  const markDirty = useCallback(() => {
    setState((current) => (current.kind === "saving" ? current : { kind: "dirty" }));
  }, []);

  const save = useCallback(
    async (patch: Record<string, unknown>) => {
      setState({ kind: "saving" });
      try {
        const res = await fetch(`/api/jobs/${jobId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) throw new Error(data.error ?? "The save was rejected.");
        setState({ kind: "saved", at: new Date().toLocaleTimeString() });
        onSaved?.();
        return true;
      } catch (err) {
        setState({ kind: "error", message: (err as Error).message });
        return false;
      }
    },
    [jobId, onSaved],
  );

  return { state, setState, markDirty, save };
}

export function SaveStatus({ state }: { state: SaveState }) {
  const { t } = useI18n();
  if (state.kind === "clean") return null;
  if (state.kind === "dirty") {
    return <span className="hint">{t.common.unsaved}</span>;
  }
  if (state.kind === "saving") {
    return (
      <span className="hint inline-flex items-center gap-2">
        <span className="working" aria-hidden="true" />
        {t.common.saving}
      </span>
    );
  }
  if (state.kind === "saved") {
    return <span className="hint">{t.common.savedAt({ time: state.at })}</span>;
  }
  return <span style={{ color: "var(--critical)", fontSize: 13 }}>{state.message}</span>;
}
