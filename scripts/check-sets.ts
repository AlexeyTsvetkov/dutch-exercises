// Checks exercise sets before they are committed: the format, the Dutch
// words the learner has not seen yet, and the tested `words` (each answer
// should name them, as in Anki, for the word levels).
// Usage: pnpm check-sets [set-id ...]
// Without ids it checks every set. It fails only on format errors; the
// unknown words are for the author to judge (an inflection it does not know,
// or a really new word to put in `newWords` or a glossary).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { annotateText } from "../src/data/lookup";
import { parseSet } from "../src/data/sets";
import { knownWords, parseCoreWords, parseSeenWords, unknownWords } from "../src/data/vocabulary";
import { getKind } from "../src/exercises/registry";
import { audioDir, clipProblem, neededClips, readManifest } from "./clips";

const root = join(import.meta.dirname, "..");
const ids = process.argv.slice(2);
const files = readdirSync(join(root, "sets"))
  .filter((file) => file.endsWith(".json"))
  .filter((file) => ids.length === 0 || ids.includes(basename(file, ".json")));

const lists = [
  ...parseSeenWords(JSON.parse(readFileSync(join(root, "vocab/seen.json"), "utf8"))).map((w) => w.word),
  ...parseCoreWords(JSON.parse(readFileSync(join(root, "vocab/core.json"), "utf8"))).map((w) => w.word),
];
let failed = false;

for (const file of files) {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(join(root, "sets", file), "utf8"));
  } catch (error) {
    failed = true;
    console.log(`✗ ${file}\n  invalid JSON: ${error instanceof Error ? error.message : String(error)}`);
    continue;
  }
  const { set, errors } = parseSet(`sets/${file}`, raw);
  if (!set) {
    failed = true;
    console.log(`✗ ${file}`);
    for (const error of errors) console.log(`  ${error}`);
    continue;
  }
  const texts: string[] = [];
  const explained = [...set.newWords];
  for (const exercise of set.exercises) {
    const kind = getKind(exercise.type)!;
    texts.push(...kind.dutchText(exercise));
    explained.push(...(kind.explainedWords?.(exercise) ?? []));
  }
  const unknown = unknownWords(texts, knownWords([...lists, ...explained]));
  const list = [...unknown].map(([word, count]) => (count > 1 ? `${word} (${count})` : word)).join(", ");
  const entries = new Set([...lists, ...set.newWords]);
  const answers = set.exercises.flatMap((exercise) => getKind(exercise.type)!.answerWords?.(exercise) ?? [exercise]);
  const untested = answers.filter((a) => !a.words?.length).map((a) => a.id);
  const strange = [...new Set(answers.flatMap((a) => a.words ?? []).filter((word) => !entries.has(word)))];
  // A set-level `skill` overrides exercises without their own `skill`; flag when that silently reclassifies skill-specific types.
  const overridden = set.skill
    ? set.exercises
        .filter((ex) => !ex.skill && ["reading", "listening", "writing", "dialogue"].includes(ex.type) && getKind(ex.type)!.skill !== set.skill)
        .map((ex) => `${ex.id} (${ex.type} -> ${set.skill})`)
    : [];
  const unusedGlossary = set.exercises.flatMap((ex) => {
    if (ex.type !== "reading" || !ex.glossary) return [];
    const glossary = ex.glossary as Record<string, string>;
    const matched = new Set<string>();
    for (const line of String(ex.text).split("\n")) {
      for (const k of annotateText(line, glossary).matchedKeys) matched.add(k);
    }
    return Object.keys(glossary)
      .filter((key) => !matched.has(key))
      .map((key) => `${ex.id}: "${key}"`);
  });
  const notes = [
    unknown.size && `${unknown.size} unknown: ${list}`,
    untested.length && `no words: ${untested.join(", ")}`,
    strange.length && `words not as in Anki: ${strange.join(", ")}`,
    overridden.length && `set skill overrides exercise without its own skill: ${overridden.join(", ")}`,
    unusedGlossary.length && `glossary words not found in text: ${unusedGlossary.join(", ")}`,
  ].filter(Boolean);
  console.log(`${notes.length ? "?" : "✓"} ${file}${notes.length ? `\n  ${notes.join("\n  ")}` : ""}`);
}

// A listening exercise without its clip cannot be done: that is an error.
const manifest = readManifest();
const clips = neededClips(files);
for (const clip of clips) {
  const problem = clipProblem(clip, manifest);
  if (!problem) continue;
  failed = true;
  console.log(`✗ audio/${clip.file} is ${problem}. Run pnpm audio.`);
}
if (ids.length === 0 && existsSync(audioDir)) {
  const used = new Set(clips.map((c) => c.file));
  for (const file of readdirSync(audioDir).filter((f) => f.endsWith(".mp3") && !used.has(f))) {
    console.log(`? audio/${file} is unused. Run pnpm audio.`);
  }
}

if (ids.length && files.length < ids.length) {
  console.log(`Not found: ${ids.filter((id) => !files.includes(`${id}.json`)).join(", ")}`);
  failed = true;
}
process.exit(failed ? 1 : 0);
