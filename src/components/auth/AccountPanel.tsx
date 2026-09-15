"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/i18n/provider";

export function AccountPanel({ name, email, phone }: { name: string; email: string; phone: string }) {
  const router = useRouter();
  const { t } = useI18n();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [state, setState] = useState<{ kind: "idle" | "busy" | "done" | "error"; message?: string }>(
    { kind: "idle" },
  );
  const [signingOut, setSigningOut] = useState(false);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setState({ kind: "busy" });
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current, next }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? t.auth.generic);
      setCurrent("");
      setNext("");
      setState({ kind: "done" });
    } catch (err) {
      setState({ kind: "error", message: (err as Error).message });
    }
  }

  async function signOut() {
    setSigningOut(true);
    await fetch("/api/auth/signout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="grid gap-5">
      <section className="card p-6">
        <h2 className="text-[15px]">{t.auth.yourDetails}</h2>
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            [t.auth.name, name],
            [t.auth.email, email],
            [t.auth.phone, phone],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="label">{label}</dt>
              <dd className="mt-1 text-[14px]">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="card p-6">
        <h2 className="text-[15px]">{t.auth.changePassword}</h2>
        <p className="hint mt-1.5">{t.auth.changePasswordNote}</p>
        <form onSubmit={changePassword} className="mt-4 grid gap-4 sm:max-w-[420px]">
          <div>
            <label className="label" htmlFor="current">
              {t.auth.currentPassword}
            </label>
            <input
              id="current"
              className="input mt-2"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="next">
              {t.auth.newPassword}
            </label>
            <input
              id="next"
              className="input mt-2"
              type="password"
              autoComplete="new-password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              required
            />
          </div>

          {state.kind === "error" && <p className="notice notice-critical">{state.message}</p>}
          {state.kind === "done" && (
            <p className="notice notice-positive">{t.auth.passwordChanged}</p>
          )}

          <div>
            <button className="btn btn-primary" disabled={state.kind === "busy"}>
              {state.kind === "busy" ? t.common.saving : t.auth.changePassword}
            </button>
          </div>
        </form>
      </section>

      <section className="card p-6">
        <h2 className="text-[15px]">{t.auth.signOut}</h2>
        <p className="hint mt-1.5">{t.auth.signOutNote}</p>
        <button className="btn btn-secondary mt-4" onClick={signOut} disabled={signingOut}>
          {signingOut ? t.auth.signingOut : t.auth.signOut}
        </button>
      </section>
    </div>
  );
}
