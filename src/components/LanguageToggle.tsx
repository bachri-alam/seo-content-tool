"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LOCALE_COOKIE, LOCALE_NAMES, LOCALE_SHORT, type Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/provider";

export function LanguageToggle() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const target: Locale = locale === "en" ? "id" : "en";

  function switchTo() {
    // A display preference, not a secret, so the client can set it directly.
    document.cookie = `${LOCALE_COOKIE}=${target}; path=/; max-age=31536000; samesite=lax`;
    startTransition(() => router.refresh());
  }

  return (
    <button
      type="button"
      className="pill"
      onClick={switchTo}
      disabled={pending}
      aria-label={t.nav.switchLanguage({ target: LOCALE_NAMES[target] })}
    >
      {LOCALE_SHORT[locale]}
    </button>
  );
}
