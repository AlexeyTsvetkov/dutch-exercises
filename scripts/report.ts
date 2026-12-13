// Prints the statistics of an exported results file as text, for the teacher (an agent).
// Usage: pnpm report <oefenen-results.json> [--days 14]
import { readFileSync } from "node:fs";
import { parseExport } from "../src/data/attempts";
import { accuracy, bySkill, byType, daily, overview, weakWords } from "../src/data/stats";

const args = process.argv.slice(2);
const file = args.find((arg) => !arg.startsWith("--"));
if (!file) {
  console.error("usage: pnpm report <oefenen-results.json> [--days N]");
  process.exit(1);
}
const days = Number(args[args.indexOf("--days") + 1]) || 14;
const attempts = parseExport(JSON.parse(readFileSync(file, "utf8")));
const pct = (t: { answers: number; correct: number }) => `${Math.round(accuracy(t) * 100)}%`;

const total = overview(attempts);
console.log(`# Results: ${total.attempts} sets, ${total.answers} answers, ${pct(total)} correct, ${total.days} days, ${total.minutes} min\n`);

console.log(`## Last ${days} days`);
for (const day of daily(attempts, new Date(), days)) {
  console.log(`${day.date}  ${day.answers ? `${String(day.answers).padStart(3)} answers  ${pct(day)}` : "  -"}`);
}

console.log("\n## By skill");
for (const skill of bySkill(attempts)) console.log(`${skill.skill.padEnd(10)} ${String(skill.answers).padStart(4)} answers  ${skill.answers ? pct(skill) : "-"}`);

console.log("\n## By exercise type");
for (const type of byType(attempts)) console.log(`${type.type.padEnd(10)} ${String(type.answers).padStart(4)} answers  ${pct(type)}`);

console.log("\n## Words to practise (wrong / answers, last answer)");
for (const word of weakWords(attempts)) {
  console.log(`${word.word.padEnd(28)} ${word.wrong}/${word.answers}  ${word.lastWrong ? "last wrong" : "last right"}`);
}

console.log("\n## Mistakes in the last 5 sets");
for (const attempt of attempts.slice(-5)) {
  const mistakes = attempt.exercises.flatMap((e) => e.items.filter((i) => !i.correct).map((i) => ({ ...i, type: e.type })));
  console.log(`${attempt.finishedAt.slice(0, 16)} ${attempt.setId}: ${mistakes.length} mistakes`);
  for (const m of mistakes) console.log(`  [${m.type}] ${m.prompt} | gave "${m.given}", expected "${m.expected}"`);
}
