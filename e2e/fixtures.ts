import type { Page } from "@playwright/test";
import type { Attempt } from "../src/data/attempts";

const words = ["het gebouw", "de vergadering", "het kaartje", "de informatie", "het abonnement", "het centrum", "de verdieping"];
const sets = ["articles-01", "reading-01", "reading-02", "articles-02", "translate-01"];

/** Twelve weeks of made-up attempts, for screenshots. */
export function sampleAttempts(today = new Date()): Attempt[] {
  const attempts: Attempt[] = [];
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let daysAgo = 83; daysAgo >= 0; daysAgo--) {
    // Some rest days, and one break of a week.
    if (random() < 0.3 || (daysAgo > 40 && daysAgo < 48)) continue;
    const day = new Date(today);
    day.setDate(day.getDate() - daysAgo);
    day.setHours(20, 0, 0, 0);
    const count = 1 + Math.floor(random() * 3);
    for (let s = 0; s < count; s++) {
      const skill = 0.5 + ((83 - daysAgo) / 83) * 0.35;
      const kinds = ["choice", "choice", "typed", "reading", "order"];
      const setId = sets[Math.floor(random() * sets.length)];
      attempts.push({
        id: `sample-${daysAgo}-${s}`,
        setId,
        setTitle: setId,
        startedAt: day.toISOString(),
        finishedAt: day.toISOString(),
        exercises: Array.from({ length: 6 + Math.floor(random() * 6) }, (_, i) => {
          const type = kinds[Math.floor(random() * kinds.length)];
          const word = words[Math.floor(random() * words.length)];
          const hard = word === "de verdieping" || word === "het abonnement";
          return {
            exerciseId: String(i),
            type,
            ms: 20_000 + Math.floor(random() * 40_000),
            items: [{ prompt: `___ ${word.split(" ")[1]}`, correct: random() < (hard ? skill - 0.35 : skill), given: "x", expected: word, words: [word] }],
          };
        }),
      });
    }
  }
  return attempts;
}

export async function seedAttempts(page: Page, attempts: Attempt[]) {
  await page.addInitScript((data) => localStorage.setItem("oefenen.attempts.v1", data), JSON.stringify(attempts));
}
