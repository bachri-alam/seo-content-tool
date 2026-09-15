import { cookies } from "next/headers";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale } from "./config";
import { dictionaryFor } from "./dictionaries";

export { dictionaryFor as getDictionary };

/**
 * The language is read on the server before the first byte is sent, so the
 * page arrives already in the right language and there is nothing to swap
 * after hydration.
 */
export async function readLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}
