import { getKind } from "../exercises/registry";
import type { Attempt } from "./attempts";
import { skills, type Skill } from "./skills";

export interface Tally {
  answers: number;
  correct: number;
}

export function accuracy({ answers, correct }: Tally): number {
  return answers === 0 ? 0 : correct / answers;
}

/** The local date of a timestamp, YYYY-MM-DD. */
export function localDate(iso: string | Date): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function items(attempts: Attempt[]) {
  return attempts.flatMap((attempt) =>
    attempt.exercises.flatMap((exercise) => exercise.items.map((item) => ({ attempt, exercise, item }))),
  );
}

function tally(list: { correct: boolean }[]): Tally {
  return { answers: list.length, correct: list.filter((x) => x.correct).length };
}

export interface Overview extends Tally {
  attempts: number;
  days: number;
  minutes: number;
}

export function overview(attempts: Attempt[]): Overview {
  const ms = attempts.flatMap((a) => a.exercises).reduce((sum, e) => sum + e.ms, 0);
  return {
    ...tally(items(attempts).map((x) => x.item)),
    attempts: attempts.length,
    days: new Set(attempts.map((a) => localDate(a.finishedAt))).size,
    minutes: Math.round(ms / 60000),
  };
}

export interface Day extends Tally {
  date: string;
}

/** Answers per day for the last `count` days, oldest first, with empty days. */
export function daily(attempts: Attempt[], today: Date, count = 14): Day[] {
  const byDate = new Map<string, { correct: boolean }[]>();
  for (const { attempt, item } of items(attempts)) {
    const date = localDate(attempt.finishedAt);
    byDate.set(date, [...(byDate.get(date) ?? []), item]);
  }
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (count - 1 - i));
    const date = localDate(d);
    return { date, ...tally(byDate.get(date) ?? []) };
  });
}

export function byType(attempts: Attempt[]): ({ type: string } & Tally)[] {
  const groups = new Map<string, { correct: boolean }[]>();
  for (const { exercise, item } of items(attempts)) groups.set(exercise.type, [...(groups.get(exercise.type) ?? []), item]);
  return [...groups].map(([type, list]) => ({ type, ...tally(list) })).sort((a, b) => b.answers - a.answers);
}

/** Answers per skill, for every skill, in the fixed order. */
export function bySkill(attempts: Attempt[]): ({ skill: Skill } & Tally)[] {
  const groups = new Map<Skill, { correct: boolean }[]>();
  for (const { exercise, item } of items(attempts)) {
    const skill = exercise.skill ?? getKind(exercise.type)?.skill ?? "vocabulary";
    groups.set(skill, [...(groups.get(skill) ?? []), item]);
  }
  return skills.map((skill) => ({ skill, ...tally(groups.get(skill) ?? []) }));
}

export interface WordStat extends Tally {
  word: string;
  wrong: number;
  /** Was the last answer that tested this word wrong? */
  lastWrong: boolean;
}

/** Words that still cause mistakes: the last answer was wrong, or it was wrong at least twice. */
export function weakWords(attempts: Attempt[]): WordStat[] {
  const words = new Map<string, boolean[]>();
  for (const { item } of items(attempts)) {
    for (const word of item.words ?? []) words.set(word, [...(words.get(word) ?? []), item.correct]);
  }
  return [...words]
    .map(([word, history]) => {
      const t = tally(history.map((correct) => ({ correct })));
      return { word, ...t, wrong: t.answers - t.correct, lastWrong: !history[history.length - 1] };
    })
    .filter((w) => w.lastWrong || w.wrong >= 2)
    .sort((a, b) => Number(b.lastWrong) - Number(a.lastWrong) || b.wrong - a.wrong || a.word.localeCompare(b.word));
}

export interface SetStat extends Tally {
  attempts: number;
  lastAt: string;
}

/** The last score of each set. */
export function lastBySet(attempts: Attempt[]): Map<string, SetStat> {
  const result = new Map<string, SetStat>();
  for (const attempt of attempts) {
    const previous = result.get(attempt.setId);
    const count = (previous?.attempts ?? 0) + 1;
    if (previous && previous.lastAt > attempt.finishedAt) {
      previous.attempts = count;
      continue;
    }
    result.set(attempt.setId, {
      ...tally(attempt.exercises.flatMap((e) => e.items)),
      attempts: count,
      lastAt: attempt.finishedAt,
    });
  }
  return result;
}
