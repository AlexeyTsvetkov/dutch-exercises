// Prints the statistics of an exported results file as text, for the teacher (an agent).
// Usage: pnpm report <zendutch-results.json> [--days 14]
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseExport } from "../src/data/attempts";
import { parseSeenWords } from "../src/data/vocabulary";
import { levelCounts, RECOGNIZED_CONTEXTS, USED_CONTEXTS, wordProgress } from "../src/data/words";
import { accuracy, byType, daily, overview, skillScores, streak, weakWords } from "../src/data/stats";

const args = process.argv.slice(2);
const file = args.find((arg) => !arg.startsWith("--"));
if (!file) {
  console.error("usage: pnpm report <zendutch-results.json> [--days N]");
  process.exit(1);
}
const daysFlag = args.indexOf("--days");
const days = daysFlag !== -1 ? Number(args[daysFlag + 1]) || 14 : 14;
const attempts = parseExport(JSON.parse(readFileSync(file, "utf8"))).sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
const pct = (t: { answers: number; correct: number }) => (t.answers ? `${Math.round(accuracy(t) * 100)}%` : "-");

const total = overview(attempts);
console.log(`# Results: ${total.attempts} sets, ${total.answers} answers, ${pct(total)} correct, ${total.days} days, ${total.minutes} min`);
const run = streak(attempts, new Date());
console.log(`Streak: ${run.days} days (longest ${run.longest}), ${run.practisedToday ? "practised today" : `${run.restLeft} rest days left`}\n`);

console.log(`## Last ${days} days`);
for (const day of daily(attempts, new Date(), days)) {
  console.log(`${day.date}  ${day.answers ? `${String(day.answers).padStart(3)} answers  ${pct(day)}` : "  -"}`);
}

console.log("\n## By skill (raw accuracy; score: recent and written answers weigh more, few answers stay near the overall level)");
for (const skill of skillScores(attempts, new Date())) {
  const score = skill.score === null ? "-" : `score ${Math.round(skill.score * 100)}%${skill.few ? " (few answers)" : ""}`;
  console.log(`${skill.skill.padEnd(10)} ${String(skill.answers).padStart(4)} answers  ${skill.answers ? pct(skill) : "-"}  ${score}`);
}

console.log("\n## By exercise type");
for (const type of byType(attempts)) console.log(`${type.type.padEnd(10)} ${String(type.answers).padStart(4)} answers  ${pct(type)}`);

console.log("\n## Words to practise (wrong / answers, last answer)");
for (const word of weakWords(attempts)) {
  console.log(`${word.word.padEnd(28)} ${word.wrong}/${word.answers}  ${word.lastWrong ? "last wrong" : "last right"}`);
}

const anki = parseSeenWords(JSON.parse(readFileSync(join(import.meta.dirname, "../vocab/seen.json"), "utf8"))).filter((w) => !w.form);
const progress = wordProgress(attempts);
const levels = levelCounts(progress, anki.map((w) => w.word));
console.log(`\n## Word levels: ${levels.seen} seen, ${levels.recognized} recognized, ${levels.used} used`);
const list = (words: string[]) => (words.length ? words.join(", ") : "-");
const steps = [...progress.values()];
console.log(`Almost recognized (correct in 1-${RECOGNIZED_CONTEXTS - 1} contexts; use them in new contexts):`);
console.log(`  ${list(steps.filter((p) => p.level === "seen").sort((a, b) => b.recognized - a.recognized).map((p) => `${p.word} (${p.recognized})`))}`);
console.log(`Recognized, not used yet (written correctly in <${USED_CONTEXTS} contexts; ask to write them):`);
console.log(`  ${list(steps.filter((p) => p.level === "recognized").map((p) => `${p.word} (${p.used})`))}`);
const untested = anki.filter((w) => !progress.has(w.word)).sort((a, b) => a.date.localeCompare(b.date));
console.log(`In Anki, never tested in the app: ${untested.length}. The oldest:`);
console.log(`  ${list(untested.slice(0, 30).map((w) => w.word))}`);

const texts = attempts.flatMap((a) => a.exercises.flatMap((e) => e.items.filter((i) => i.graded === false).map((i) => ({ at: a.finishedAt, ...i }))));
console.log(`\n## Free writing to correct: ${texts.length} texts`);
for (const t of texts) {
  console.log(`${t.at.slice(0, 16)} | ${t.prompt}`);
  console.log(`  Use: ${(t.words ?? []).join(", ")}`);
  console.log(t.given.split("\n").map((line) => `  > ${line}`).join("\n"));
}

const lookupCounts = new Map<string, number>();
for (const attempt of attempts) {
  for (const exercise of attempt.exercises) {
    for (const word of exercise.lookups ?? []) lookupCounts.set(word, (lookupCounts.get(word) ?? 0) + 1);
  }
}
if (lookupCounts.size > 0) {
  const ankiSet = new Set(anki.map((w) => w.word));
  console.log(`\n## Words looked up while reading (${lookupCounts.size} unique)`);
  for (const [word, count] of [...lookupCounts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
    console.log(`${word.padEnd(28)} ${String(count).padStart(2)}x  ${ankiSet.has(word) ? "in Anki (shaky)" : "new"}`);
  }
}

console.log("\n## Mistakes in the last 5 sets");
for (const attempt of attempts.slice(-5)) {
  const mistakes = attempt.exercises.flatMap((e) => e.items.filter((i) => !i.correct).map((i) => ({ ...i, type: e.type })));
  console.log(`${attempt.finishedAt.slice(0, 16)} ${attempt.setId}: ${mistakes.length} mistakes`);
  for (const m of mistakes) console.log(`  [${m.type}] ${m.prompt} | gave "${m.given}", expected "${m.expected}"`);
}
