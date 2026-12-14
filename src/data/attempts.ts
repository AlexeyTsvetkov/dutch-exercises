import { z } from "zod";
import type { ItemResult } from "../exercises/types";
import { skillSchema, type Skill } from "./skills";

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
  /** Words the learner looked up while reading this exercise. */
  lookups?: string[];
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

const itemResultSchema = z.object({
  part: z.string().optional(),
  prompt: z.string(),
  promptLang: z.enum(["nl", "en"]).optional(),
  correct: z.boolean(),
  given: z.string(),
  expected: z.string(),
  words: z.array(z.string()).optional(),
  mode: z.enum(["recognize", "produce"]).optional(),
  graded: z.boolean().optional(),
});

const attemptExerciseSchema = z.object({
  exerciseId: z.string(),
  setId: z.string().optional(),
  type: z.string(),
  skill: skillSchema.optional(),
  ms: z.number(),
  items: z.array(itemResultSchema),
  lookups: z.array(z.string()).optional(),
});

const attemptSchema = z.object({
  id: z.string().min(1),
  setId: z.string().min(1),
  setTitle: z.string(),
  startedAt: z.string().min(1),
  finishedAt: z.string().min(1),
  exercises: z.array(attemptExerciseSchema),
});

const resultsExportSchema = z.object({
  app: z.literal("oefenen"),
  version: z.literal(1),
  exportedAt: z.string(),
  attempts: z.array(attemptSchema),
});

/** Adds the attempts that are not there yet (by id), sorted by time. */
export function mergeAttempts(current: Attempt[], incoming: Attempt[]): Attempt[] {
  const ids = new Set(current.map((a) => a.id));
  const merged = [...current, ...incoming.filter((a) => !ids.has(a.id))];
  return merged.sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
}

export function parseExport(data: unknown): Attempt[] {
  const parsed = resultsExportSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error("This is not a ZenDutch results file");
  }
  return parsed.data.attempts;
}
