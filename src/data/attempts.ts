import type { ItemResult } from "../exercises/types";
import type { Skill } from "./skills";

/** One finished run of a set. This is what the results page and the export use. */
export interface Attempt {
  id: string;
  setId: string;
  setTitle: string;
  startedAt: string;
  finishedAt: string;
  exercises: AttemptExercise[];
}

export interface AttemptExercise {
  exerciseId: string;
  /** The set the exercise comes from, when it is not the attempt's set (a Today mix). */
  setId?: string;
  type: string;
  /** Missing in results from before skills existed; then the type's skill counts. */
  skill?: Skill;
  /** Time from showing the exercise to the last answer. */
  ms: number;
  items: ItemResult[];
}

/**
 * The file format of an export. Bump `version` when the shape changes.
 * `app` is the app's first name: it stays, so that older exports still import.
 */
export interface ResultsExport {
  app: "oefenen";
  version: 1;
  exportedAt: string;
  attempts: Attempt[];
}

/** Adds the attempts that are not there yet (by id), sorted by time. */
export function mergeAttempts(current: Attempt[], incoming: Attempt[]): Attempt[] {
  const ids = new Set(current.map((a) => a.id));
  const merged = [...current, ...incoming.filter((a) => !ids.has(a.id))];
  return merged.sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
}

export function parseExport(data: unknown): Attempt[] {
  const file = data as Partial<ResultsExport> | null;
  if (file?.app !== "oefenen" || file.version !== 1 || !Array.isArray(file.attempts)) {
    throw new Error("This is not a ZenDutch results file");
  }
  return file.attempts;
}
