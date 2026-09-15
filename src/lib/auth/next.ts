/**
 * Validates a redirect target that arrived in a query string.
 *
 * Only a path on this site is allowed. An open redirect on a sign in page is
 * the standard way a phishing link borrows a trusted domain, so anything that
 * could resolve to another host is rejected outright.
 */
export function safeNext(raw: string | null | undefined): string | null {
  if (!raw) return null;

  let value: string;
  try {
    value = decodeURIComponent(raw);
  } catch {
    return null;
  }

  if (!value.startsWith("/")) return null;
  // Browsers read "//host" and "/\host" as protocol relative URLs.
  if (value.length > 1 && (value[1] === "/" || value[1] === "\\")) return null;
  // A control character can be used to smuggle a second line past a check.
  if (/[\u0000-\u001f\u007f]/.test(value)) return null;
  if (/^\/+\s*[a-z][a-z0-9+.-]*:/i.test(value)) return null;

  return value;
}
