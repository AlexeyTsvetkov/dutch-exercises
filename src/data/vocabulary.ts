/**
 * The vocabulary check: which Dutch words in a set the learner has not seen.
 * It knows the common inflections (werkt, grote, huizen), not all of them,
 * so its output is a list for the author to judge, not a hard rule.
 */

const WORD = /[\p{L}']+(?:-[\p{L}']+)*/gu;

/** Splits text into lower-case words. Capitalized words inside a sentence are names and are skipped. */
export function words(text: string): string[] {
  const result: string[] = [];
  let afterStartS = false;
  for (const match of text.matchAll(WORD)) {
    const word = match[0].replace(/^'+|'+$/g, "");
    if (!word) continue;
    const before = text.slice(0, match.index).trimEnd();
    // "'s Avonds" at the start of a sentence: the word after 's is capitalized too.
    const sentenceStart: boolean = before === "" || /[.!?:"(]$/.test(before) || /\n\s*$/.test(text.slice(0, match.index)) || afterStartS;
    afterStartS = sentenceStart && match[0] === "'s";
    if (!sentenceStart && /^\p{Lu}/u.test(word)) continue;
    result.push(word.toLowerCase());
  }
  return result;
}

const VOWEL = /[aeiou]/;

/** The word and the forms the learner can be expected to recognize from it. */
export function forms(word: string): string[] {
  const result = new Set([word]);
  // Nouns: plural and diminutive. Adjectives: -e, comparative, superlative.
  for (const ending of ["en", "s", "'s", "e", "er", "ste", "je", "tje"]) result.add(word + ending);
  // volwassene → volwassenen
  if (word.endsWith("e")) result.add(word + "n");
  // groot → grote, duur → dure: a double vowel becomes single before -e(n).
  const long = word.match(/^(.*)(aa|ee|oo|uu)([^aeiou])$/);
  if (long) for (const ending of ["e", "en", "er"]) result.add(long[1] + long[2][0] + long[3] + ending);
  // Verbs: werken → werk, werkt; zitten → zit; maken → maak; leven → leef; lezen → lees.
  if (word.endsWith("en") && word.length > 3) {
    let stem = word.slice(0, -2);
    if (/([^aeiou])\1$/.test(stem)) stem = stem.slice(0, -1);
    else if (/[^aeiou][aeiou][^aeiou]$/.test(stem) && !/(ij|ie|eu|ou|ui|oe|ei)[^aeiou]$/.test(stem)) {
      stem = stem.slice(0, -1) + stem.at(-2) + stem.at(-1);
    }
    stem = stem.replace(/v$/, "f").replace(/z$/, "s");
    result.add(stem);
    result.add(stem + "t");
    result.add(stem + "d");
  }
  return [...result].filter((form) => VOWEL.test(form) || form.length > 1);
}

/** Every known word with its forms, from lines like "de vergadering" or "tot en met". */
export function knownWords(entries: string[]): Set<string> {
  const known = new Set<string>();
  for (const entry of entries) for (const word of words(entry.toLowerCase())) for (const form of forms(word)) known.add(form);
  return known;
}

/** Unknown words in the texts, with how often each appears. */
export function unknownWords(texts: string[], known: Set<string>): Map<string, number> {
  const unknown = new Map<string, number>();
  for (const word of texts.flatMap(words)) {
    if (!known.has(word)) unknown.set(word, (unknown.get(word) ?? 0) + 1);
  }
  return unknown;
}

/** Reads a word list: one entry per line, `#` starts a comment. Columns after a tab are ignored. */
export function parseWordList(text: string): string[] {
  return parseSeenList(text).map((entry) => entry.word);
}

export interface SeenWord {
  word: string;
  /** The first Anki review, YYYY-MM-DD; empty for the core list. */
  date: string;
  /** A verb form (werkt, ben), not a word of its own. */
  form: boolean;
}

/** Reads the export of `seen_words.py`: `<dutch>\t<date>[\tform]` per line. */
export function parseSeenList(text: string): SeenWord[] {
  return text
    .split("\n")
    .map((line) => line.replace(/#.*/, "").split("\t").map((column) => column.trim()))
    .filter(([word]) => word)
    .map(([word, date = "", form]) => ({ word, date, form: form === "form" }));
}
