import { getKind } from "../exercises/registry";
import { scored } from "../exercises/types";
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
    attempt.exercises.flatMap((exercise) => scored(exercise.items).map((item) => ({ attempt, exercise, item }))),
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
  /** Ungraded items (free writing) submitted on this day. */
  written?: number;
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

/** Days until an answer counts half. */
export const SCORE_HALF_LIFE_DAYS = 21;
/** How many answers the overall accuracy counts as in a skill's score. */
export const SCORE_PRIOR_ANSWERS = 10;
/** Below this weight of recent answers, a skill score is uncertain. */
export const SCORE_FEW_ANSWERS = 20;

export interface SkillScore extends Tally {
  skill: Skill;
  /** The estimate, 0 to 1, or null when the skill has no answers. */
  score: number | null;
  /** The weight of the answers behind the score: recent and written answers weigh more. */
  weight: number;
  /** Too few recent answers to trust the score. */
  few: boolean;
}

/**
 * A realistic score per skill, in place of raw accuracy. Each answer weighs
 * less as it gets older (half after `SCORE_HALF_LIFE_DAYS`), and an answer the
 * learner wrote weighs double one they chose. A skill starts at the overall
 * accuracy, counted as `SCORE_PRIOR_ANSWERS` answers, and its own answers move
 * it from there: one good exercise does not give 100%.
 */
export function skillScores(attempts: Attempt[], today: Date): SkillScore[] {
  const groups = new Map<Skill, { correct: boolean; weight: number }[]>();
  for (const { attempt, exercise, item } of items(attempts)) {
    const skill = exercise.skill ?? getKind(exercise.type)?.skill ?? "vocabulary";
    const age = Math.max(0, (today.getTime() - new Date(attempt.finishedAt).getTime()) / 86_400_000);
    const mode = item.mode ?? getKind(exercise.type)?.mode;
    const weight = 0.5 ** (age / SCORE_HALF_LIFE_DAYS) * (mode === "produce" ? 2 : 1);
    groups.set(skill, [...(groups.get(skill) ?? []), { correct: item.correct, weight }]);
  }
  const sum = (list: { correct: boolean; weight: number }[], onlyCorrect = false) =>
    list.reduce((total, x) => total + (onlyCorrect && !x.correct ? 0 : x.weight), 0);
  const all = [...groups.values()].flat();
  const prior = sum(all) > 0 ? sum(all, true) / sum(all) : 0.5;
  return skills.map((skill) => {
    const list = groups.get(skill) ?? [];
    const weight = sum(list);
    return {
      skill,
      ...tally(list),
      score: list.length ? (sum(list, true) + SCORE_PRIOR_ANSWERS * prior) / (weight + SCORE_PRIOR_ANSWERS) : null,
      weight,
      few: weight < SCORE_FEW_ANSWERS,
    };
  });
}

export interface WordStat extends Tally {
  word: string;
  wrong: number;
  /** Was the last answer that tested this word wrong? */
  lastWrong: boolean;
}

/** Words that still cause mistakes: the last answer was wrong, or it was wrong at least twice. */
export function weakWords(attempts: Attempt[]): WordStat[] {
  const ordered = [...attempts].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  const words = new Map<string, boolean[]>();
  for (const { item } of items(ordered)) {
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
      ...tally(scored(attempt.exercises.flatMap((e) => e.items))),
      attempts: count,
      lastAt: attempt.finishedAt,
    });
  }
  return result;
}

/** Adds days to a local date, YYYY-MM-DD. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + days);
  return localDate(d);
}

/** Answers per day for whole weeks, Monday to Sunday, ending with the week of `today`. */
export function activity(attempts: Attempt[], today: Date, weeks: number): Day[] {
  const end = localDate(today);
  const mondayOffset = (new Date(`${end}T12:00:00`).getDay() + 6) % 7;
  const start = addDays(end, -mondayOffset - (weeks - 1) * 7);
  const byDate = new Map<string, { correct: boolean }[]>();
  const writtenByDate = new Map<string, number>();
  for (const attempt of attempts) {
    const date = localDate(attempt.finishedAt);
    for (const exercise of attempt.exercises) {
      for (const item of exercise.items) {
        if (item.graded === false) writtenByDate.set(date, (writtenByDate.get(date) ?? 0) + 1);
        else byDate.set(date, [...(byDate.get(date) ?? []), item]);
      }
    }
  }
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const date = addDays(start, i);
    const written = writtenByDate.get(date);
    return { date, ...tally(byDate.get(date) ?? []), ...(written ? { written } : {}) };
  });
}

/** Rest days in a row that do not break a streak. */
export const REST_DAYS = 2;

export interface Streak {
  /** Practice days in the current streak; 0 if it is broken. */
  days: number;
  longest: number;
  practisedToday: boolean;
  /** Days the learner can skip before the streak breaks: from tomorrow if practised today, else from today. */
  restLeft: number;
}

/**
 * A streak is a run of practice days where no more than `REST_DAYS` days in
 * a row are missed. One or two days off do not break it, so a missed day is
 * not a reason to stop.
 */
export function streak(attempts: Attempt[], today: Date): Streak {
  const todayDate = localDate(today);
  const dates = [...new Set(attempts.map((a) => localDate(a.finishedAt)))].filter((date) => date <= todayDate).sort();
  const runs: number[] = [];
  let previous: string | undefined;
  for (const date of dates) {
    if (previous && date > addDays(previous, REST_DAYS + 1)) runs.push(0);
    if (runs.length === 0) runs.push(0);
    runs[runs.length - 1]++;
    previous = date;
  }
  // Missed days after the last practice, today not counted: today is not over.
  const missed = previous ? Math.round((Date.parse(todayDate) - Date.parse(previous)) / 86_400_000) - 1 : Infinity;
  const practisedToday = previous === todayDate;
  const alive = practisedToday || missed <= REST_DAYS;
  return {
    days: alive ? runs[runs.length - 1] : 0,
    longest: Math.max(0, ...runs),
    practisedToday,
    restLeft: practisedToday ? REST_DAYS : alive ? REST_DAYS - missed : 0,
  };
}
