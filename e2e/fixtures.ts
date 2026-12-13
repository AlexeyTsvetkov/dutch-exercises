import type { Page } from "@playwright/test";
import type { Attempt } from "../src/data/attempts";

const words = ["het gebouw", "de vergadering", "het kaartje", "de informatie", "het abonnement", "het centrum", "de verdieping"];

/** Two weeks of made-up attempts, for screenshots. */
export function sampleAttempts(today = new Date()): Attempt[] {
  const attempts: Attempt[] = [];
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let daysAgo = 13; daysAgo >= 0; daysAgo--) {
    if ([10, 6, 2].includes(daysAgo)) continue;
    const day = new Date(today);
    day.setDate(day.getDate() - daysAgo);
    day.setHours(20, 0, 0, 0);
    const sets = 1 + Math.floor(random() * 2);
    for (let s = 0; s < sets; s++) {
      const skill = 0.55 + (13 - daysAgo) * 0.025;
      const kinds = ["choice", "choice", "typed", "reading", "order"];
      attempts.push({
        id: `sample-${daysAgo}-${s}`,
        setId: s ? "reading-01" : "articles-01",
        setTitle: s ? "Reading: the library is closed" : "de or het: the rules",
        startedAt: day.toISOString(),
        finishedAt: day.toISOString(),
        exercises: Array.from({ length: 6 + Math.floor(random() * 6) }, (_, i) => {
          const type = kinds[Math.floor(random() * kinds.length)];
          const word = words[(i + daysAgo) % words.length];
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
