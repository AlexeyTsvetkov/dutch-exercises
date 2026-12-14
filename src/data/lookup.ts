/**
 * In-passage word lookup and Dutch separable-verb matching.
 *
 * Two tiers:
 * 1. `annotateText()` marks unseen/glossed words inline (including split verbs,
 *    co-highlighting both halves via a shared `linkId`).
 * 2. `lookupSelection()` resolves a learner's text selection against the
 *    exercise glossary and local vocabulary (`vocab/seen.json` + `vocab/core.json`),
 *    detecting split verbs in the surrounding clause even if only one half is selected.
 */
import { forms } from "./vocabulary";

export interface VocabEntry {
  word: string;
  meaning?: string;
}

export interface GlossInfo {
  /** Shared across both halves of a split verb so hovering either highlights both. */
  linkId: string;
  /** Base form / dictionary key (e.g. "uitnodigen", "de praktijk"). */
  headword: string;
  meaning: string;
  /** Shown for split verbs, e.g. "nodigt … uit". */
  splitNote?: string;
}

export interface TextSpan {
  text: string;
  gloss?: GlossInfo;
}

export interface LookupMatch {
  headword: string;
  meaning?: string;
  splitNote?: string;
  source: "glossary" | "vocab";
}

const WORD = /[\p{L}']+(?:-[\p{L}']+)*/gu;

/** Longest-first so "terug" matches before "te", "over" before "op", etc. */
export const SEPARABLE_PREFIXES = [
  "binnen",
  "buiten",
  "terug",
  "samen",
  "onder",
  "over",
  "voor",
  "door",
  "aan",
  "bij",
  "mee",
  "toe",
  "uit",
  "weg",
  "af",
  "in",
  "na",
  "om",
  "op",
] as const;

/** Particles that are never noun-governing prepositions. */
const PURE_PARTICLES = new Set(["mee", "af", "weg", "terug", "samen", "toe"]);

/** Determiners/pronouns that signal a preposition + noun phrase ("op het perron"), not a stranded verb particle. */
const DETERMINERS = new Set([
  "de",
  "het",
  "een",
  "mijn",
  "jouw",
  "je",
  "zijn",
  "haar",
  "uw",
  "ons",
  "onze",
  "jullie",
  "hun",
  "dit",
  "dat",
  "deze",
  "die",
  "elk",
  "elke",
  "ieder",
  "iedere",
  "alle",
  "veel",
  "weinig",
  "geen",
  "welke",
  "welk",
]);

/** Prepositions that commonly start a trailing prepositional phrase ("uit voor het feest"). */
const PREPOSITIONS = new Set([
  "aan",
  "achter",
  "bij",
  "binnen",
  "boven",
  "door",
  "in",
  "met",
  "na",
  "naar",
  "naast",
  "om",
  "onder",
  "op",
  "over",
  "per",
  "sinds",
  "te",
  "tegen",
  "tijdens",
  "tot",
  "tussen",
  "uit",
  "van",
  "vanaf",
  "via",
  "voor",
  "zonder",
]);

/** Clause-splitting conjunctions so a verb in one clause does not pair with a particle in another. */
const CLAUSE_BREAKERS = new Set([
  "en",
  "maar",
  "want",
  "of",
  "omdat",
  "dat",
  "als",
  "toen",
  "terwijl",
  "wanneer",
  "zodat",
  "hoewel",
  "voordat",
  "nadat",
]);

/** High-frequency irregular Dutch verbs: [finite forms..., past participle]. */
const IRREGULAR_VERBS: Record<string, { finite: string[]; participle: string }> = {
  beginnen: { finite: ["begin", "begint", "begon", "begonnen"], participle: "begonnen" },
  blijven: { finite: ["blijf", "blijft", "bleef", "bleven"], participle: "gebleven" },
  brengen: { finite: ["breng", "brengt", "bracht", "brachten"], participle: "gebracht" },
  denken: { finite: ["denk", "denkt", "dacht", "dachten"], participle: "gedacht" },
  doen: { finite: ["doe", "doet", "deed", "deden"], participle: "gedaan" },
  drinken: { finite: ["drink", "drinkt", "dronk", "dronken"], participle: "gedronken" },
  eten: { finite: ["eet", "at", "aten"], participle: "gegeten" },
  gaan: { finite: ["ga", "gaat", "ging", "gingen"], participle: "gegaan" },
  geven: { finite: ["geef", "geeft", "gaf", "gaven"], participle: "gegeven" },
  houden: { finite: ["houd", "hou", "houdt", "hield", "hielden"], participle: "gehouden" },
  kijken: { finite: ["kijk", "kijkt", "keek", "keken"], participle: "gekeken" },
  komen: { finite: ["kom", "komt", "kwam", "kwamen"], participle: "gekomen" },
  kopen: { finite: ["koop", "koopt", "kocht", "kochten"], participle: "gekocht" },
  lezen: { finite: ["lees", "leest", "las", "lazen"], participle: "gelezen" },
  liggen: { finite: ["lig", "ligt", "lag", "lagen"], participle: "gelegen" },
  lopen: { finite: ["loop", "loopt", "liep", "liepen"], participle: "gelopen" },
  nemen: { finite: ["neem", "neemt", "nam", "namen"], participle: "genomen" },
  rijden: { finite: ["rij", "rijd", "rijdt", "reed", "reden"], participle: "gereden" },
  schrijven: { finite: ["schrijf", "schrijft", "schreef", "schreven"], participle: "geschreven" },
  slapen: { finite: ["slaap", "slaapt", "sliep", "sliepen"], participle: "geslapen" },
  sluiten: { finite: ["sluit", "sloot", "sloten"], participle: "gesloten" },
  spreken: { finite: ["spreek", "spreekt", "sprak", "spraken"], participle: "gesproken" },
  staan: { finite: ["sta", "staat", "stond", "stonden"], participle: "gestaan" },
  trekken: { finite: ["trek", "trekt", "trok", "trokken"], participle: "getrokken" },
  vallen: { finite: ["val", "valt", "viel", "vielen"], participle: "gevallen" },
  vinden: { finite: ["vind", "vindt", "vond", "vonden"], participle: "gevonden" },
  vragen: { finite: ["vraag", "vraagt", "vroeg", "vroegen"], participle: "gevraagd" },
  weten: { finite: ["weet", "wist", "wisten"], participle: "geweten" },
  zeggen: { finite: ["zeg", "zegt", "zei", "zeiden"], participle: "gezegd" },
  zien: { finite: ["zie", "ziet", "zag", "zagen"], participle: "gezien" },
  zitten: { finite: ["zit", "zat", "zaten"], participle: "gezeten" },
  zoeken: { finite: ["zoek", "zoekt", "zocht", "zochten"], participle: "gezocht" },
};

/** Splits an infinitive into separable prefix + base verb, if it looks like one (e.g. "uitnodigen" → uit + nodigen). */
export function splitSeparable(word: string): { prefix: string; rest: string } | undefined {
  const clean = word.trim().toLowerCase();
  if (clean.includes(" ")) return undefined;
  for (const prefix of SEPARABLE_PREFIXES) {
    if (!clean.startsWith(prefix)) continue;
    const rest = clean.slice(prefix.length);
    if (rest.length < 4) continue;
    if (rest in IRREGULAR_VERBS || rest.endsWith("en")) return { prefix, rest };
  }
  return undefined;
}

/** Finite forms of a simple (unprefixed) Dutch verb infinitive. */
function verbFiniteForms(infinitive: string): string[] {
  const result = new Set<string>([infinitive]);
  const irregular = IRREGULAR_VERBS[infinitive];
  if (irregular) {
    for (const f of irregular.finite) result.add(f);
  }
  for (const f of forms(infinitive)) result.add(f);
  if (infinitive.endsWith("en") && infinitive.length > 3) {
    const rawStem = infinitive.slice(0, -2);
    // Unstressed endings (-igen, -elen, -eren, -enen) keep a single vowel: nodigen → nodig/nodigt, leveren → lever/levert.
    if (/(ig|el|er|en)$/.test(rawStem) && rawStem.length > 3) {
      result.add(rawStem);
      result.add(rawStem + "t");
      result.add(rawStem + "de");
      result.add(rawStem + "den");
    }
    const baseForms = forms(infinitive);
    const stem = baseForms.find((f) => f !== infinitive && !f.endsWith("en") && !f.endsWith("t") && !f.endsWith("d") && f.length < infinitive.length);
    if (stem) {
      for (const ending of ["te", "ten", "de", "den"]) result.add(stem + ending);
    }
  }
  return [...result];
}

/** Unsplit forms of a separable verb (infinitive + past participle like "ingevuld", "meegenomen", "uitgenodigd"). */
function separableUnsplitForms(prefix: string, rest: string): string[] {
  const result = new Set<string>([prefix + rest]);
  const irregular = IRREGULAR_VERBS[rest];
  if (irregular) {
    result.add(prefix + irregular.participle);
  } else if (rest.endsWith("en") && rest.length > 3) {
    const rawStem = rest.slice(0, -2);
    const stems = new Set<string>(forms(rest).filter((f) => f.length < rest.length));
    if (/(ig|el|er|en)$/.test(rawStem) && rawStem.length > 3) stems.add(rawStem);
    for (const f of stems) {
      result.add(prefix + "ge" + f);
      result.add(prefix + "ge" + f + "t");
      result.add(prefix + "ge" + f + "d");
    }
  }
  return [...result];
}

/** All single-word inflected forms we expect to match for a dictionary entry (after stripping de/het/een). */
export function entryForms(entry: string): string[] {
  const base = entry.trim().toLowerCase().replace(/^(de|het|een)\s+/, "");
  if (!base || base.includes(" ")) return [];
  const result = new Set<string>(forms(base));
  if (base in IRREGULAR_VERBS) {
    for (const f of IRREGULAR_VERBS[base].finite) result.add(f);
    result.add(IRREGULAR_VERBS[base].participle);
  }
  const sep = splitSeparable(base);
  if (sep) {
    for (const f of separableUnsplitForms(sep.prefix, sep.rest)) result.add(f);
  }
  return [...result];
}

interface Token {
  text: string;
  lower: string;
  start: number;
  end: number;
  clause: number;
}

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let clause = 0;
  let prevEnd = 0;
  for (const match of text.matchAll(WORD)) {
    const raw = match[0];
    const lead = raw.match(/^'+/)?.[0].length ?? 0;
    const trail = raw.match(/'+$/ )?.[0].length ?? 0;
    const clean = raw.slice(lead, raw.length - trail);
    if (!clean) continue;
    const start = match.index + lead;
    const end = start + clean.length;
    const between = text.slice(prevEnd, start);
    if (tokens.length > 0 && /[.!?;:,\n]/.test(between)) clause++;
    const lower = clean.toLowerCase();
    // Conjunctions start a new clause (except "'s" contractions or the very first word).
    if (tokens.length > 0 && CLAUSE_BREAKERS.has(lower)) clause++;
    tokens.push({ text: clean, lower, start, end, clause });
    prevEnd = end;
  }
  return tokens;
}

/**
 * True when token `idx` looks like a stranded separable particle in its clause,
 * rather than a preposition governing a following noun phrase ("op het perron").
 */
function isClauseParticle(tokens: Token[], idx: number): boolean {
  const token = tokens[idx];
  if (PURE_PARTICLES.has(token.lower)) return true;
  const next = tokens[idx + 1];
  // Last token in the clause: definitely not a preposition before a noun phrase.
  if (!next || next.clause !== token.clause) return true;
  // Followed by a determiner ("op het perron", "in de keuken"): preposition, not a particle.
  if (DETERMINERS.has(next.lower)) return false;
  // Followed by another preposition ("nodigt haar uit voor het feest") or infinitive marker "te".
  if (PREPOSITIONS.has(next.lower)) return true;
  // Followed by a clause-final verb/infinitive ("dat hij morgen opstaat" / "op kan staan").
  const afterNext = tokens[idx + 2];
  if ((!afterNext || afterNext.clause !== token.clause) && (next.lower.endsWith("en") || next.lower in IRREGULAR_VERBS)) return true;
  return false;
}

/** Parses an explicit split-verb glossary key like "neem ... mee" or "staat … op". */
function parseExplicitSplitKey(key: string): { verb: string; particle: string } | undefined {
  const match = key.trim().toLowerCase().match(/^([\p{L}-]+)\s*(?:\.{3}|…)\s*([\p{L}-]+)$/u);
  return match ? { verb: match[1], particle: match[2] } : undefined;
}

/**
 * Annotates `text` with inline gloss spans for every entry in `glossary`.
 * Handles multi-word phrases, inflected nouns/verbs, and split separable verbs
 * (co-highlighting both halves with the same `linkId`).
 */
export function annotateText(text: string, glossary: Record<string, string>): { spans: TextSpan[]; matchedKeys: Set<string> } {
  const entries = Object.entries(glossary);
  if (entries.length === 0) return { spans: [{ text }], matchedKeys: new Set() };

  const tokens = tokenize(text);
  if (tokens.length === 0) return { spans: [{ text }], matchedKeys: new Set() };

  // Character-range marks to apply; non-overlapping.
  interface Mark {
    start: number;
    end: number;
    gloss: GlossInfo;
  }
  const claimed = new Set<number>(); // token indices already claimed
  const marks: Mark[] = [];
  const matchedKeys = new Set<string>();
  let nextId = 1;

  const isFree = (from: number, to: number) => {
    for (let i = from; i <= to; i++) if (claimed.has(i)) return false;
    return true;
  };
  const claim = (from: number, to: number, gloss: GlossInfo) => {
    for (let i = from; i <= to; i++) claimed.add(i);
    marks.push({ start: tokens[from].start, end: tokens[to].end, gloss });
    matchedKeys.add(gloss.headword);
  };

  // 1. Multi-word phrases (excluding "de/het/een <noun>" and explicit "a ... b" keys), longest first.
  const phrases = entries
    .filter(([key]) => !parseExplicitSplitKey(key) && key.trim().replace(/^(de|het|een)\s+/i, "").includes(" "))
    .map(([headword, meaning]) => ({ headword, meaning, words: tokenize(headword).map((t) => t.lower) }))
    .filter((p) => p.words.length > 1)
    .sort((a, b) => b.words.length - a.words.length);

  for (const phrase of phrases) {
    for (let i = 0; i <= tokens.length - phrase.words.length; i++) {
      if (!isFree(i, i + phrase.words.length - 1)) continue;
      if (phrase.words.every((w, k) => tokens[i + k].lower === w)) {
        claim(i, i + phrase.words.length - 1, { linkId: `g${nextId++}`, headword: phrase.headword, meaning: phrase.meaning });
      }
    }
  }

  // 2. Separable verbs (both automatic from infinitives like "uitnodigen" and explicit "neem ... mee" keys).
  const separables: { headword: string; meaning: string; prefix: string; rest?: string; finite: Set<string>; unsplit: Set<string> }[] = [];
  for (const [headword, meaning] of entries) {
    const explicit = parseExplicitSplitKey(headword);
    if (explicit) {
      separables.push({
        headword,
        meaning,
        prefix: explicit.particle,
        finite: new Set([explicit.verb]),
        unsplit: new Set(),
      });
      continue;
    }
    const sep = splitSeparable(headword);
    if (sep) {
      separables.push({
        headword,
        meaning,
        prefix: sep.prefix,
        rest: sep.rest,
        finite: new Set(verbFiniteForms(sep.rest)),
        unsplit: new Set(separableUnsplitForms(sep.prefix, sep.rest)),
      });
    }
  }

  // 2a. Unsplit separable forms ("uitnodigen", "ingevuld") and "prefix + te + rest" ("in te vullen").
  for (const sep of separables) {
    for (let i = 0; i < tokens.length; i++) {
      if (claimed.has(i)) continue;
      if (sep.unsplit.has(tokens[i].lower)) {
        claim(i, i, { linkId: `g${nextId++}`, headword: sep.headword, meaning: sep.meaning });
        continue;
      }
      if (
        sep.rest &&
        i + 2 < tokens.length &&
        isFree(i, i + 2) &&
        tokens[i].lower === sep.prefix &&
        tokens[i + 1].lower === "te" &&
        tokens[i + 2].lower === sep.rest &&
        tokens[i].clause === tokens[i + 2].clause
      ) {
        claim(i, i + 2, { linkId: `g${nextId++}`, headword: sep.headword, meaning: sep.meaning });
      }
    }
  }

  // 2b. Split across a clause: conjugated verb followed later in the same clause by its particle.
  for (const sep of separables) {
    for (let i = 0; i < tokens.length; i++) {
      if (claimed.has(i) || !sep.finite.has(tokens[i].lower)) continue;
      // Find the matching particle later in the same clause.
      for (let j = i + 1; j < tokens.length && tokens[j].clause === tokens[i].clause; j++) {
        if (claimed.has(j) || tokens[j].lower !== sep.prefix) continue;
        if (!isClauseParticle(tokens, j)) continue;
        const linkId = `g${nextId++}`;
        const splitNote = `${tokens[i].text.toLowerCase()} … ${tokens[j].text.toLowerCase()}`;
        const gloss: GlossInfo = { linkId, headword: sep.headword, meaning: sep.meaning, splitNote };
        claim(i, i, gloss);
        claim(j, j, gloss);
        break;
      }
    }
  }

  // 3. Single-word glossary entries (including "de/het/een <word>").
  const singleMap = new Map<string, { headword: string; meaning: string }>();
  for (const [headword, meaning] of entries) {
    if (parseExplicitSplitKey(headword)) continue;
    for (const form of entryForms(headword)) {
      if (!singleMap.has(form)) singleMap.set(form, { headword, meaning });
    }
  }

  for (let i = 0; i < tokens.length; i++) {
    if (claimed.has(i)) continue;
    const hit = singleMap.get(tokens[i].lower);
    if (hit) {
      claim(i, i, { linkId: `g${nextId++}`, headword: hit.headword, meaning: hit.meaning });
    }
  }

  // Build ordered TextSpan[] preserving all characters verbatim.
  marks.sort((a, b) => a.start - b.start);
  const spans: TextSpan[] = [];
  let cursor = 0;
  for (const mark of marks) {
    if (mark.start > cursor) spans.push({ text: text.slice(cursor, mark.start) });
    spans.push({ text: text.slice(mark.start, mark.end), gloss: mark.gloss });
    cursor = mark.end;
  }
  if (cursor < text.length) spans.push({ text: text.slice(cursor) });
  return { spans, matchedKeys };
}

/**
 * Looks up a learner's selection within a passage, checking:
 * 1. Exact phrase match in glossary or local vocabulary
 * 2. Split separable verb in the surrounding clause (whether the learner selected
 *    the verb, the stranded particle, or the whole span)
 * 3. Single-word / inflected match in glossary or local vocabulary
 */
export function lookupSelection(params: {
  selectedText: string;
  clauseText: string;
  glossary?: Record<string, string>;
  dictionary: VocabEntry[];
}): LookupMatch[] {
  const selectedTokens = tokenize(params.selectedText);
  if (selectedTokens.length === 0) return [];

  const glossaryEntries: { headword: string; meaning: string; source: "glossary" }[] = Object.entries(params.glossary ?? {}).map(
    ([headword, meaning]) => ({ headword, meaning, source: "glossary" }),
  );
  const vocabEntries: { headword: string; meaning?: string; source: "vocab" }[] = params.dictionary.map((d) => ({
    headword: d.word,
    meaning: d.meaning,
    source: "vocab",
  }));
  const allEntries = [...glossaryEntries, ...vocabEntries];

  // Index by normalized headword / phrase and by inflected forms.
  const byPhrase = new Map<string, { headword: string; meaning?: string; source: "glossary" | "vocab" }>();
  const byForm = new Map<string, { headword: string; meaning?: string; source: "glossary" | "vocab" }[]>();
  const bySeparable = new Map<string, { headword: string; meaning?: string; source: "glossary" | "vocab"; prefix: string; rest: string }[]>();

  for (const entry of allEntries) {
    const norm = tokenize(entry.headword).map((t) => t.lower).join(" ");
    if (norm && !byPhrase.has(norm)) byPhrase.set(norm, entry);

    const stripped = entry.headword.trim().toLowerCase().replace(/^(de|het|een)\s+/, "");
    if (stripped && !byPhrase.has(stripped)) byPhrase.set(stripped, entry);

    for (const f of entryForms(entry.headword)) {
      const list = byForm.get(f) ?? [];
      if (!list.some((x) => x.headword === entry.headword)) list.push(entry);
      byForm.set(f, list);
    }

    const sep = splitSeparable(entry.headword);
    if (sep) {
      const list = bySeparable.get(sep.prefix) ?? [];
      if (!list.some((x) => x.headword === entry.headword)) list.push({ ...entry, prefix: sep.prefix, rest: sep.rest });
      bySeparable.set(sep.prefix, list);
    }
  }

  const results: LookupMatch[] = [];
  const push = (match: LookupMatch) => {
    if (!results.some((r) => r.headword === match.headword)) results.push(match);
  };

  const selectedPhrase = selectedTokens.map((t) => t.lower).join(" ");
  const clauseTokens = tokenize(params.clauseText);

  // 1. Exact multi-word phrase match.
  if (selectedTokens.length > 1) {
    const exact = byPhrase.get(selectedPhrase);
    if (exact) push(exact);
    // Check if the selection starts with a verb and ends with its separable particle ("Neem ook het document mee").
    const first = selectedTokens[0];
    const last = selectedTokens[selectedTokens.length - 1];
    for (const sep of bySeparable.get(last.lower) ?? []) {
      if (verbFiniteForms(sep.rest).includes(first.lower)) {
        push({ headword: sep.headword, meaning: sep.meaning, splitNote: `${first.lower} … ${last.lower}`, source: sep.source });
      }
    }
    return results;
  }

  // Single-word selection:
  const word = selectedTokens[0].lower;

  // 2. Check if this single word is either half of a split separable verb in the same clause.
  // Locate the selected word in clauseTokens (match all occurrences in the clause).
  for (let idx = 0; idx < clauseTokens.length; idx++) {
    if (clauseTokens[idx].lower !== word) continue;
    const c = clauseTokens[idx].clause;

    // 2a. Selected word is the finite verb → look ahead in the same clause for a stranded particle.
    for (let j = idx + 1; j < clauseTokens.length && clauseTokens[j].clause === c; j++) {
      const candidates = bySeparable.get(clauseTokens[j].lower);
      if (!candidates || !isClauseParticle(clauseTokens, j)) continue;
      for (const sep of candidates) {
        if (verbFiniteForms(sep.rest).includes(word)) {
          push({ headword: sep.headword, meaning: sep.meaning, splitNote: `${word} … ${clauseTokens[j].lower}`, source: sep.source });
        }
      }
    }

    // 2b. Selected word is a stranded clause particle → look backwards in the same clause for its finite verb.
    const candidates = bySeparable.get(word);
    if (candidates && isClauseParticle(clauseTokens, idx)) {
      for (let j = idx - 1; j >= 0 && clauseTokens[j].clause === c; j--) {
        for (const sep of candidates) {
          if (verbFiniteForms(sep.rest).includes(clauseTokens[j].lower)) {
            push({ headword: sep.headword, meaning: sep.meaning, splitNote: `${clauseTokens[j].lower} … ${word}`, source: sep.source });
          }
        }
      }
    }
  }

  // 3. Regular single-word / inflected lookup.
  const exact = byPhrase.get(word);
  if (exact) push(exact);
  for (const hit of byForm.get(word) ?? []) push(hit);

  return results;
}

/** External Wiktionary fallback link for a Dutch word or headword. */
export function wiktionaryUrl(word: string): string {
  const lemma = word.trim().replace(/^(de|het|een)\s+/i, "");
  return `https://en.wiktionary.org/wiki/${encodeURIComponent(lemma.toLowerCase())}#Dutch`;
}
