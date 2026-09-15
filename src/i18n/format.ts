import { INTL_LOCALE, type Locale } from "./config";

export interface Formatters {
  n(value: number): string;
  dateTime(value: string | Date): string;
  time(value: string | Date): string;
}

export function formattersFor(locale: Locale): Formatters {
  const tag = INTL_LOCALE[locale];
  return {
    n: (value) => new Intl.NumberFormat(tag).format(value),
    dateTime: (value) =>
      new Intl.DateTimeFormat(tag, { dateStyle: "medium", timeStyle: "short" }).format(
        typeof value === "string" ? new Date(value) : value,
      ),
    time: (value) =>
      new Intl.DateTimeFormat(tag, { timeStyle: "medium" }).format(
        typeof value === "string" ? new Date(value) : value,
      ),
  };
}

/**
 * English marks plurals and Indonesian does not, so this stays a small helper
 * rather than a full plural rule engine.
 */
export function plural(n: number, one: string, other: string): string {
  return n === 1 ? one : other;
}
