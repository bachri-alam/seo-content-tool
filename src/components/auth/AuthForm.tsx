"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/i18n/provider";
import { safeNext } from "@/lib/auth/next";

interface Field {
  name: string;
  label: string;
  type: string;
  autoComplete?: string;
  hint?: string;
}

export function AuthForm({
  mode,
  next,
  fields,
  title,
  intro,
  submitLabel,
  submittingLabel,
  altPrompt,
  altLabel,
  altHref,
}: {
  mode: "signin" | "signup";
  next: string | null;
  fields: Field[];
  title: string;
  intro: string;
  submitLabel: string;
  submittingLabel: string;
  altPrompt: string;
  altLabel: string;
  altHref: string;
}) {
  const router = useRouter();
  const { t } = useI18n();
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? t.auth.generic);
      router.replace(safeNext(next) ?? "/");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const withNext = next ? `${altHref}?next=${encodeURIComponent(next)}` : altHref;

  return (
    <div className="mx-auto w-full max-w-[460px] px-6 py-12">
      <h1 className="text-[26px]">{title}</h1>
      <p className="hint mt-2">{intro}</p>

      <form onSubmit={submit} className="card mt-6 grid gap-5 p-6">
        {fields.map((field) => (
          <div key={field.name}>
            <label className="label" htmlFor={field.name}>
              {field.label}
            </label>
            <input
              id={field.name}
              className="input mt-2"
              type={field.type}
              autoComplete={field.autoComplete}
              value={values[field.name] ?? ""}
              onChange={(e) => setValues({ ...values, [field.name]: e.target.value })}
              required
            />
            {field.hint && <p className="hint mt-1.5">{field.hint}</p>}
          </div>
        ))}

        {error && <p className="notice notice-critical">{error}</p>}

        <button className="btn btn-primary" disabled={busy}>
          {busy ? submittingLabel : submitLabel}
        </button>
      </form>

      <p className="hint mt-5">
        {altPrompt}{" "}
        <Link href={withNext} className="link">
          {altLabel}
        </Link>
      </p>
    </div>
  );
}
