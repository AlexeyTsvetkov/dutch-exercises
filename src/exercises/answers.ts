/**
 * Makes typed answers comparable: case, extra spaces, final punctuation and
 * curly quotes do not count. Accents do count (één is not een).
 */
export function normalizeAnswer(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[‘’`]/g, "'")
    .replace(/[“”]/g, '"')
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.!?]+$/, "")
    .trim();
}

export function isAccepted(given: string, accepted: string[]): boolean {
  const normalized = normalizeAnswer(given);
  return accepted.some((answer) => normalizeAnswer(answer) === normalized);
}

function stripAccents(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

/** True when the answer would match if diacritics were ignored (e.g. "een" vs "één", "cafe" vs "café"). */
export function isAccentOnlyMismatch(given: string, accepted: string[]): boolean {
  if (isAccepted(given, accepted)) return false;
  const normalized = stripAccents(normalizeAnswer(given));
  return accepted.some((answer) => stripAccents(normalizeAnswer(answer)) === normalized);
}
