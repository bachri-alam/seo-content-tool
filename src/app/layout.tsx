import type { Metadata } from "next";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { I18nProvider } from "@/i18n/provider";
import { getDictionary, readLocale } from "@/i18n/server";
import { getSessionUser } from "@/lib/auth/session";
import { getSettingsStatus } from "@/lib/settings";

export const metadata: Metadata = {
  title: "SEO Content Intelligence",
  description:
    "Read the top ten Google results for a keyword, score how well your format fits that page, then build the brief, outline and draft.",
};

const DONATE = [
  { href: "https://trakteer.id/faoozul", label: "Trakteer" },
  { href: "https://ko-fi.com/faoozul", label: "Ko-fi" },
];

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await readLocale();
  const t = getDictionary(locale);
  const user = await getSessionUser();
  // The status pills are resolved on the server, so the nav never flashes the
  // wrong state and the health endpoint can stay free of account details.
  const status = user ? await getSettingsStatus(user.id) : null;

  return (
    <html lang={locale} className="h-full">
      <body className="flex min-h-full flex-col">
        <I18nProvider locale={locale}>
          <Nav
            user={user ? { name: user.name } : null}
            ai={
              status
                ? {
                    ready:
                      status.aiProvider === "openai"
                        ? status.openai.configured
                        : status.ai.configured,
                    label: status.aiProvider === "openai" ? status.openai.label : "Claude",
                  }
                : null
            }
            serp={status ? { active: status.serp.active } : null}
          />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-[var(--line)]">
            <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-3 px-6 py-4">
              <p className="text-[12.5px] text-[var(--ink-faint)]">{t.footer.note}</p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="hint">{t.footer.support}</span>
                {DONATE.map((d) => (
                  <a
                    key={d.label}
                    className="btn btn-secondary btn-sm"
                    href={d.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t.footer.opensNewTab({ name: d.label })}
                  >
                    {d.label}
                  </a>
                ))}
              </div>
            </div>
          </footer>
        </I18nProvider>
      </body>
    </html>
  );
}
