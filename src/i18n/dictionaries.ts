import type { Locale } from "./config";
import { en, type Dictionary } from "./messages/en";
import { id } from "./messages/id";

/**
 * Both dictionaries live here, importable from the server and the browser.
 *
 * Messages are functions where they interpolate, and a function cannot be
 * serialised from a server component to a client one. So the provider is given
 * a locale and looks the dictionary up itself rather than receiving it.
 */
export const DICTIONARIES: Record<Locale, Dictionary> = { en, id };

export function dictionaryFor(locale: Locale): Dictionary {
  return DICTIONARIES[locale] ?? en;
}

export type { Dictionary };
