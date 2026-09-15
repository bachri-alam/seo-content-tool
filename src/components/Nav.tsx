"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useI18n } from "@/i18n/provider";

interface Props {
  user: { name: string } | null;
  ai: { ready: boolean; label: string } | null;
  serp: { active: string } | null;
}

export function Nav({ user, ai, serp }: Props) {
  const pathname = usePathname();
  const { t } = useI18n();
  const links = [
    { href: "/", label: t.nav.newResearch },
    { href: "/history", label: t.nav.history },
    { href: "/settings", label: t.nav.settings },
    { href: "/tutorial", label: t.nav.tutorial },
  ];
  const serpReady = Boolean(serp && serp.active !== "keyless");

  return (
    <header className="border-b border-[var(--line)] bg-[var(--page)]">
      <div className="mx-auto flex max-w-[1160px] flex-wrap items-center gap-x-6 gap-y-3 px-6 py-3">
        <Link href="/" className="display text-[16px]">
          {t.nav.brand}
        </Link>

        <nav className="flex flex-wrap items-center gap-1">
          {links.map(({ href, label }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`rounded-[var(--radius-sm)] px-3 py-1.5 text-[13.5px] ${
                  active
                    ? "bg-[var(--surface-sunken)] font-medium text-[var(--ink)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <LanguageToggle />

          {user && ai && serp && (
            <>
              <Link href="/settings" className="pill" title={t.nav.aiTitle}>
                <Status ok={ai.ready} />
                {ai.ready ? t.nav.aiReady({ name: ai.label }) : t.nav.aiUnset}
              </Link>
              <Link href="/settings" className="pill" title={t.nav.serpTitle}>
                <Status ok={serpReady} />
                {serpReady ? t.nav.serpReady({ name: serp.active }) : t.nav.serpUnset}
              </Link>
            </>
          )}

          {user ? (
            <Link href="/account" className="pill">
              {user.name}
            </Link>
          ) : (
            <>
              <Link href="/signin" className="btn btn-secondary btn-sm">
                {t.nav.signIn}
              </Link>
              <Link href="/signup" className="btn btn-primary btn-sm">
                {t.nav.signUp}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function Status({ ok }: { ok: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-[7px] w-[7px] rounded-full"
      style={{ background: ok ? "var(--positive)" : "var(--caution)" }}
    />
  );
}
