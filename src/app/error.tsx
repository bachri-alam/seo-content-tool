"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/provider";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n();

  return (
    <div className="mx-auto w-full max-w-[560px] px-6 py-16">
      <h1 className="text-[24px]">{t.errors.crashTitle}</h1>
      <p className="hint mt-2">{t.errors.crashBody}</p>
      <p className="hint mt-2">{t.errors.ifItKeeps}</p>
      <div className="mt-6 flex flex-wrap gap-2">
        <button className="btn btn-primary" onClick={reset}>
          {t.errors.tryAgain}
        </button>
        <Link href="/" className="btn btn-secondary">
          {t.errors.goHome}
        </Link>
      </div>
    </div>
  );
}
