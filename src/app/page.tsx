import { ResearchForm } from "@/components/ResearchForm";
import { getDictionary, readLocale } from "@/i18n/server";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth/session";
import { aiIsConfigured, getSettings, resolveSerpProvider } from "@/lib/settings";
import { CONTENT_TYPES, COUNTRIES, DEPTHS, LANGUAGES } from "@/lib/catalog";

export const dynamic = "force-dynamic";

type Params = Promise<Record<string, string | string[] | undefined>>;

const one = (value: string | string[] | undefined): string =>
  Array.isArray(value) ? (value[0] ?? "") : (value ?? "");

/**
 * The form values are validated here rather than in the browser, so a hand
 * written query string can never put an unknown value into component state.
 */
export default async function HomePage({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  const t = getDictionary(await readLocale());
  const user = await getSessionUser();
  const settings = user ? await getSettings(user.id) : null;
  const needsKeys = settings
    ? !aiIsConfigured(settings) || resolveSerpProvider(settings) === "keyless"
    : false;

  const keyword = one(params.keyword).slice(0, 200);
  const country = COUNTRIES.some((c) => c.code === one(params.country)) ? one(params.country) : "id";
  const language = LANGUAGES.some((l) => l.code === one(params.language))
    ? one(params.language)
    : "id";
  const contentType = CONTENT_TYPES.some((c) => c.value === one(params.contentType))
    ? one(params.contentType)
    : "article";
  const depth = DEPTHS.some((d) => d.value === one(params.depth)) ? one(params.depth) : "full";

  return (
    <div className="mx-auto w-full max-w-[760px] px-6 py-10">
      <h1 className="text-[28px] leading-tight">{t.home.title}</h1>
      <p className="hint mt-2 max-w-[620px]">{t.home.intro}</p>

      {needsKeys && (
        <div className="notice notice-caution mt-6 flex flex-wrap items-center justify-between gap-3">
          <span className="max-w-[560px]">{t.home.needKeys}</span>
          <Link href="/tutorial#paste-keys" className="btn btn-secondary btn-sm">
            {t.home.openTutorial}
          </Link>
        </div>
      )}

      <div className="mt-7">
        <ResearchForm
          signedIn={Boolean(user)}
          defaults={{ keyword, country, contentType, language, depth, deepMode: one(params.deep) === "1" }}
        />
      </div>
    </div>
  );
}
