import Link from "next/link";
import { getDictionary, readLocale } from "@/i18n/server";

export default async function NotFound() {
  const t = getDictionary(await readLocale());

  return (
    <div className="mx-auto w-full max-w-[560px] px-6 py-16">
      <h1 className="text-[24px]">{t.errors.notFoundTitle}</h1>
      <p className="hint mt-2">{t.errors.notFoundBody}</p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/" className="btn btn-primary">
          {t.errors.goHome}
        </Link>
        <Link href="/tutorial" className="btn btn-secondary">
          {t.errors.openTutorialLink}
        </Link>
      </div>
    </div>
  );
}
