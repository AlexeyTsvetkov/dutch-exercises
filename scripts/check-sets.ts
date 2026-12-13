// Checks exercise sets before they are committed: the format, and the Dutch
// words the learner has not seen yet.
// Usage: pnpm check-sets [set-id ...]
// Without ids it checks every set. It fails only on format errors; the
// unknown words are for the author to judge (an inflection it does not know,
// or a really new word to put in `newWords` or a glossary).
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { parseSet } from "../src/data/sets";
import { knownWords, parseWordList, unknownWords } from "../src/data/vocabulary";
import { getKind } from "../src/exercises/registry";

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
  console.log(`${unknown.size ? "?" : "✓"} ${file}${unknown.size ? `: ${unknown.size} unknown: ${list}` : ""}`);
}

if (ids.length && files.length < ids.length) {
  console.log(`Not found: ${ids.filter((id) => !files.includes(`${id}.json`)).join(", ")}`);
  failed = true;
}
process.exit(failed ? 1 : 0);
