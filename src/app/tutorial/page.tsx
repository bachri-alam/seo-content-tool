import type { Metadata } from "next";
import { TutorialSections } from "@/components/TutorialSections";
import { tutorialFor } from "@/content/tutorial";
import { getDictionary, readLocale } from "@/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const tutorial = tutorialFor(await readLocale());
  return { title: `${tutorial.title} | SEO Content Intelligence` };
}

const DONATE = [
  { href: "https://trakteer.id/faoozul", label: "Trakteer" },
  { href: "https://ko-fi.com/faoozul", label: "Ko-fi" },
];

export default async function TutorialPage() {
  const locale = await readLocale();
  const t = getDictionary(locale);
  const tutorial = tutorialFor(locale);

  return (
    <div className="mx-auto w-full max-w-[1160px] px-6 py-10">
      <h1 className="text-[28px] leading-tight">{tutorial.title}</h1>
      <p className="hint mt-2 max-w-[680px]">{tutorial.intro}</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[220px_minmax(0,760px)] lg:gap-10">
        <nav aria-label={tutorial.contentsLabel} className="lg:sticky lg:top-6 lg:self-start">
          <p className="label">{tutorial.contentsLabel}</p>
          <ol className="card divide-rows mt-2">
            {tutorial.sections.map((section, index) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="flex gap-2.5 px-4 py-2.5 text-[13.5px] text-[var(--ink-muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
                >
                  <span className="tabular-nums text-[var(--ink-faint)]">{index + 1}</span>
                  <span>{section.title}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="min-w-0">
          <TutorialSections sections={tutorial.sections} />

          <div className="card mt-8 flex flex-wrap items-center justify-between gap-3 p-5">
            <span className="text-[14px] font-medium">{t.footer.support}</span>
            <span className="flex flex-wrap gap-2">
              {DONATE.map((d) => (
                <a
                  key={d.label}
                  className="btn btn-secondary"
                  href={d.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t.footer.opensNewTab({ name: d.label })}
                >
                  {d.label}
                </a>
              ))}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
