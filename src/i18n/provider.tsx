"use client";

import { createContext, useContext, useMemo } from "react";
import { DEFAULT_LOCALE, type Locale } from "./config";
import { dictionaryFor, type Dictionary } from "./dictionaries";
import { formattersFor, type Formatters } from "./format";

interface Value {
  locale: Locale;
  t: Dictionary;
  fmt: Formatters;
}

const I18nContext = createContext<Value>({
  locale: DEFAULT_LOCALE,
  t: dictionaryFor(DEFAULT_LOCALE),
  fmt: formattersFor(DEFAULT_LOCALE),
});

/** Only the locale crosses the server boundary. The dictionary is looked up here. */
export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const value = useMemo<Value>(
    () => ({ locale, t: dictionaryFor(locale), fmt: formattersFor(locale) }),
    [locale],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): Value {
  return useContext(I18nContext);
}
