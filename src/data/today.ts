import { getKind } from "../exercises/registry";
import { scored } from "../exercises/types";
import type { Attempt } from "./attempts";
import { exerciseSkill, type Exercise, type ExerciseSet } from "./sets";
import { skills, type Skill } from "./skills";
import { addDays, localDate, weakWords } from "./stats";
import { wordProgress, type Level } from "./words";

/** The daily goal and the length of a mix. */
export const GOAL_MINUTES = 10;

/** Days before a word comes back, by level: new words soon, recognized later, used occasionally for retention. */
const SPACING: Record<Level, number> = { seen: 1, recognized: 3, used: 21 };

export type Reason = "due" | "weak" | "skill" | "new";

export const reasonLabels: Record<Reason, string> = {
  due: "review",
  weak: "difficult",
  skill: "least practised",
  new: "new",
};

export interface MixItem {
  set: ExerciseSet;
  exercise: Exercise;
  reason: Reason;
  /** The weak or due words that made it pick the exercise. */
  words: string[];
  /** Estimated time, in seconds. */
  seconds: number;
}

/** A rough time for an exercise: a text to read or a clip takes longer than a single answer. */
export function estimateSeconds(exercise: Exercise): number {
  const answers = getKind(exercise.type)?.questionCount?.(exercise) ?? 1;
  const extra: Record<string, number> = { reading: 120, listening: 30, writing: 180, dialogue: 30, cloze: 30 };
  return 20 * answers + (extra[exercise.type] ?? 0);
}

function testedWords(exercise: Exercise): string[] {
  const kind = getKind(exercise.type);
  return (kind?.answerWords?.(exercise) ?? [exercise]).flatMap((a) => a.words ?? []);
}

/** Answers (including ungraded writing texts) per skill in the last 14 days. */
export function recentPractice(attempts: Attempt[], today: Date): Map<Skill, number> {
  const since = addDays(localDate(today), -13);
  const counts = new Map<Skill, number>(skills.map((s) => [s, 0]));
  for (const attempt of attempts) {
    if (localDate(attempt.finishedAt) < since) continue;
    for (const exercise of attempt.exercises) {
      const skill = exercise.skill ?? getKind(exercise.type)?.skill ?? "vocabulary";
      counts.set(skill, counts.get(skill)! + exercise.items.length);
    }
  }
  return counts;
}

/** Of the given skills, the one with the fewest answers in the last 14 days. */
export function leastPractisedSkill(attempts: Attempt[], today: Date, among: readonly Skill[] = skills): Skill | undefined {
  return [...recentPractice(attempts, today)].filter(([s]) => among.includes(s)).sort((a, b) => a[1] - b[1])[0]?.[0];
}

/**
 * Today's mix, about `GOAL_MINUTES` long: exercises with words that are due
 * again (best in a context the learner has not done), weak words, one
 * exercise for the least practised skill, and new exercises to fill up.
 */
export function todayMix(sets: ExerciseSet[], attempts: Attempt[], today: Date, budgetSeconds = GOAL_MINUTES * 60): MixItem[] {
  const todayDate = localDate(today);
  const progress = wordProgress(attempts);
  const weak = new Set(weakWords(attempts).map((w) => w.word));
  const lastAnswered = new Map<string, string>();
  const lastDone = new Map<string, string>();
  for (const attempt of attempts) {
    const date = localDate(attempt.finishedAt);
    for (const exercise of attempt.exercises) {
      const context = `${exercise.setId ?? attempt.setId}/${exercise.exerciseId}`;
      if ((lastDone.get(context) ?? "") < date) lastDone.set(context, date);
      for (const item of scored(exercise.items)) for (const word of item.words ?? []) if ((lastAnswered.get(word) ?? "") < date) lastAnswered.set(word, date);
    }
  }
  const due = (word: string) => {
    const level = progress.get(word)?.level ?? "seen";
    const last = lastAnswered.get(word);
    return last !== undefined && addDays(last, SPACING[level]) <= todayDate;
  };

  const candidates = sets.flatMap((set) =>
    set.exercises.map((exercise) => {
      const done = lastDone.get(`${set.id}/${exercise.id}`);
      const words = testedWords(exercise);
      return {
        set,
        exercise,
        done,
        words,
        due: words.filter(due),
        weak: words.filter((w) => weak.has(w)),
        skill: exerciseSkill(set, exercise),
        seconds: estimateSeconds(exercise),
      };
    }),
  );
  // Not the same exercise twice in three days: a word should come back in a new context.
  const fresh = candidates.filter((c) => !c.done || addDays(c.done, 3) <= todayDate);
  // A skill that has no exercise left cannot be practised today.
  const skill = leastPractisedSkill(attempts, today, [...new Set(fresh.map((c) => c.skill))]);
  // The last exercise may go a little over the budget.
  const slack = budgetSeconds * 0.1;
  const score = (c: (typeof candidates)[number]) => (c.done ? 0 : 1) + c.due.length * 2 + c.weak.length * 3;

  const mix: MixItem[] = [];
  let left = budgetSeconds;
  const covered = new Set<string>();
  const take = (c: (typeof candidates)[number] | undefined, reason: Reason) => {
    if (!c || mix.some((m) => m.exercise === c.exercise) || c.seconds > left + slack) return;
    const words = reason === "weak" ? c.weak : reason === "due" ? c.due : [];
    mix.push({ set: c.set, exercise: c.exercise, reason, words: [...new Set(words)], seconds: c.seconds });
    left -= c.seconds;
    for (const w of c.words) covered.add(w);
  };
  const best = (list: typeof candidates) =>
    [...list].sort((a, b) => score(b) - score(a) || a.seconds - b.seconds || a.set.id.localeCompare(b.set.id))[0];
  take(best(fresh.filter((c) => c.skill === skill)), "skill");
  for (const kind of ["weak", "due"] as const) {
    for (;;) {
      const next = best(
        fresh.filter((c) => {
          const targetWords = kind === "weak" ? c.weak : c.due;
          return targetWords.some((w) => !covered.has(w)) && !mix.some((m) => m.exercise === c.exercise) && c.seconds <= left + slack;
        }),
      );
      if (!next || left <= 0) break;
      take(next, kind);
    }
  }
  while (left > 0) {
    const next = best(fresh.filter((c) => !c.done && !mix.some((m) => m.exercise === c.exercise) && c.seconds <= left + slack));
    if (!next) break;
    take(next, "new");
  }
  return mix;
}

/** The mix as one set for the player. Each exercise keeps its own set in `source`, for the audio and the word levels. */
export function mixSet(mix: MixItem[]): ExerciseSet {
  return {
    id: "today",
    title: "Today",
    created: localDate(new Date()),
    tags: [],
    newWords: [],
    exercises: mix.map(({ set, exercise }) => ({
      ...exercise,
      id: `${set.id}/${exercise.id}`,
      skill: exerciseSkill(set, exercise),
      source: { setId: set.id, exerciseId: exercise.id, exam: set.tags.includes("exam") || undefined },
    })),
  };
}

/** Minutes practised today. */
export function minutesToday(attempts: Attempt[], today: Date): number {
  const date = localDate(today);
  const ms = attempts.filter((a) => localDate(a.finishedAt) === date).flatMap((a) => a.exercises).reduce((sum, e) => sum + e.ms, 0);
  return Math.round(ms / 60000);
}
