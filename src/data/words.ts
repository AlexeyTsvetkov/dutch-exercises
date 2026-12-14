import { getKind } from "../exercises/registry";
import { scored, type Mode } from "../exercises/types";
import type { Attempt } from "./attempts";
import { addDays, localDate } from "./stats";

/**
 * How deep a word goes. Anki gives `seen`; understanding it in several
 * contexts makes it `recognized`, and writing it yourself in several
 * contexts makes it `used`.
 */
export type Level = "seen" | "recognized" | "used";

/** Different exercises with a correct answer that a word needs for each level. */
export const RECOGNIZED_CONTEXTS = 3;
export const USED_CONTEXTS = 2;

export interface WordProgress {
  word: string;
  /** Contexts (exercises) with a correct answer that tests the word. Writing it counts too. */
  recognized: number;
  /** Contexts where the learner wrote the word correctly. */
  used: number;
  level: Level;
  /** The local dates when the word reached each level in the app. */
  recognizedOn?: string;
  usedOn?: string;
}

/** The progress of every word that an answer has tested. */
export function wordProgress(attempts: Attempt[]): Map<string, WordProgress> {
  const contexts = new Map<string, { recognized: Set<string>; used: Set<string>; progress: WordProgress }>();
  const ordered = [...attempts].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  for (const attempt of ordered) {
    const date = localDate(attempt.finishedAt);
    for (const exercise of attempt.exercises) {
      const context = `${exercise.setId ?? attempt.setId}/${exercise.exerciseId}`;
      for (const item of scored(exercise.items)) {
        if (!item.correct) continue;
        const mode: Mode = item.mode ?? getKind(exercise.type)?.mode ?? "recognize";
        for (const word of item.words ?? []) {
          let entry = contexts.get(word);
          if (!entry) {
            entry = { recognized: new Set(), used: new Set(), progress: { word, recognized: 0, used: 0, level: "seen" } };
            contexts.set(word, entry);
          }
          const p = entry.progress;
          entry.recognized.add(context);
          if (mode === "produce") entry.used.add(context);
          p.recognized = entry.recognized.size;
          p.used = entry.used.size;
          if (!p.recognizedOn && p.recognized >= RECOGNIZED_CONTEXTS) p.recognizedOn = date;
          if (!p.usedOn && p.used >= USED_CONTEXTS) p.usedOn = date;
          p.level = p.usedOn ? "used" : p.recognizedOn ? "recognized" : "seen";
        }
      }
    }
  }
  return new Map([...contexts].map(([word, entry]) => [word, entry.progress]));
}

export interface LevelCounts {
  /** Words from Anki (verb forms not counted), plus any word the app tested. */
  seen: number;
  recognized: number;
  used: number;
}

/** How many words reached each level. A used word is also recognized, and every word is seen. */
export function levelCounts(progress: Map<string, WordProgress>, ankiWords: string[]): LevelCounts {
  const all = new Set([...ankiWords, ...progress.keys()]);
  const list = [...progress.values()];
  return {
    seen: all.size,
    recognized: list.filter((p) => p.level !== "seen").length,
    used: list.filter((p) => p.level === "used").length,
  };
}

export interface GrowthPoint extends LevelCounts {
  date: string;
}

/** The level counts at the end of each day, from the first Anki review to `today`. */
export function wordGrowth(progress: Map<string, WordProgress>, anki: { word: string; date: string }[], today: string): GrowthPoint[] {
  const firstSeen = new Map<string, string>();
  for (const { word, date } of anki) if (date) firstSeen.set(word, date);
  const add = (counts: Map<string, number>, date: string) => counts.set(date, (counts.get(date) ?? 0) + 1);
  const seen = new Map<string, number>();
  const recognized = new Map<string, number>();
  const used = new Map<string, number>();
  for (const date of firstSeen.values()) add(seen, date);
  for (const p of progress.values()) {
    // A word tested in the app but not in Anki counts as seen when it reached recognized or used.
    const reachedOn = p.recognizedOn ?? p.usedOn;
    if (!firstSeen.has(p.word) && reachedOn) add(seen, reachedOn);
    if (p.recognizedOn) add(recognized, p.recognizedOn);
    else if (p.usedOn) add(recognized, p.usedOn);
    if (p.usedOn) add(used, p.usedOn);
  }
  const dates = [...seen.keys(), ...recognized.keys()].sort();
  if (dates.length === 0) return [];
  const points: GrowthPoint[] = [];
  const total = { seen: 0, recognized: 0, used: 0 };
  for (let date = dates[0]; date <= today; date = addDays(date, 1)) {
    total.seen += seen.get(date) ?? 0;
    total.recognized += recognized.get(date) ?? 0;
    total.used += used.get(date) ?? 0;
    points.push({ date, ...total });
  }
  return points;
}
