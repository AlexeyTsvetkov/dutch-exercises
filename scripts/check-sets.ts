// Checks exercise sets before they are committed: the format, the Dutch
// words the learner has not seen yet, and the tested `words` (each answer
// should name them, as in Anki, for the word levels).
// Usage: pnpm check-sets [set-id ...]
// Without ids it checks every set. It fails only on format errors; the
// unknown words are for the author to judge (an inflection it does not know,
// or a really new word to put in `newWords` or a glossary).
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { parseSet } from "../src/data/sets";
import { knownWords, parseWordList, unknownWords } from "../src/data/vocabulary";
import { getKind } from "../src/exercises/registry";
import { clipProblem, neededClips, readManifest } from "./clips";

const root = join(import.meta.dirname, "..");
const ids = process.argv.slice(2);
const files = readdirSync(join(root, "sets"))
  .filter((file) => file.endsWith(".json"))
  .filter((file) => ids.length === 0 || ids.includes(basename(file, ".json")));

const lists = ["vocab/seen.txt", "vocab/core.txt"].flatMap((file) => parseWordList(readFileSync(join(root, file), "utf8")));
let failed = false;

for (const file of files) {
  const { set, errors } = parseSet(`sets/${file}`, JSON.parse(readFileSync(join(root, "sets", file), "utf8")));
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
  const notes = [
    unknown.size && `${unknown.size} unknown: ${list}`,
    untested.length && `no words: ${untested.join(", ")}`,
    strange.length && `words not as in Anki: ${strange.join(", ")}`,
    overridden.length && `set skill overrides exercise without its own skill: ${overridden.join(", ")}`,
  ].filter(Boolean);
  console.log(`${notes.length ? "?" : "✓"} ${file}${notes.length ? `\n  ${notes.join("\n  ")}` : ""}`);
}

// A listening exercise without its clip cannot be done: that is an error.
const manifest = readManifest();
for (const clip of neededClips(files)) {
  const problem = clipProblem(clip, manifest);
  if (!problem) continue;
  failed = true;
  console.log(`✗ audio/${clip.file} is ${problem}. Run pnpm audio.`);
}

if (ids.length && files.length < ids.length) {
  console.log(`Not found: ${ids.filter((id) => !files.includes(`${id}.json`)).join(", ")}`);
  failed = true;
}
process.exit(failed ? 1 : 0);
