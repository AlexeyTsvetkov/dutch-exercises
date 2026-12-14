import type { ComponentType } from "react";
import { z } from "zod";
import { skillSchema, type Skill } from "../data/skills";

/**
 * How an answer uses its words: `recognize` (understand them: choose, read)
 * or `produce` (write them yourself).
 */
export type Mode = "recognize" | "produce";

/** One scored answer. A multi-part exercise (a reading text) gives one per question. */
export interface ItemResult {
  /** The question id inside a multi-part exercise. */
  part?: string;
  /** The question as the learner saw it. */
  prompt: string;
  /** Language of `prompt` ("nl" by default, "en" for English prompts). */
  promptLang?: "nl" | "en";
  correct: boolean;
  given: string;
  expected: string;
  /** The words this answer tests, for the per-word statistics. */
  words?: string[];
  /** Set by the player from the type, unless the view knows better. */
  mode?: Mode;
  /** False for free writing: the teacher reads it, so it has no score and no word level. */
  graded?: boolean;
}

/** The answers that have a score. */
export function scored(items: ItemResult[]): ItemResult[] {
  return items.filter((item) => item.graded !== false);
}

export interface CompleteMeta {
  /** Words the learner hovered/tapped or looked up in a reading passage. */
  lookups?: string[];
}

export interface ExerciseViewProps<T> {
  exercise: T;
  /** The URL of the exercise's audio clip, if there is one (see `src/data/audio.ts`). */
  audio?: string;
  /** True when the exercise belongs to an `exam`-tagged set (word hints start hidden). */
  exam?: boolean;
  /** Called once, when the learner has answered everything in the exercise. */
  onComplete(results: ItemResult[], meta?: CompleteMeta): void;
}

/** An exercise type: how its JSON looks, how it is shown, and which Dutch it contains. */
export interface ExerciseKind<T extends { type: string } = { type: string }> {
  type: T["type"];
  /** A short name, shown above the exercise, for example "Choice". */
  label: string;
  /** The skill it trains, unless the exercise or its set says otherwise. */
  skill: Skill;
  /** How its answers use their words, unless an answer says otherwise. */
  mode: Mode;
  schema: z.ZodType<T>;
  View: ComponentType<ExerciseViewProps<T>>;
  /** All Dutch text in the exercise, for the vocabulary check. */
  dutchText(exercise: T): string[];
  /** Words the exercise explains itself (a glossary). The vocabulary check accepts them. */
  explainedWords?(exercise: T): string[];
  /** How many answers the exercise asks for. One if not set. */
  questionCount?(exercise: T): number;
  /** The words each answer tests, for the set check. If not set: one answer with the exercise's `words`. */
  answerWords?(exercise: T): { id: string; words?: string[] }[];
}

/** Fields that every exercise has. */
export const baseExercise = z.object({
  id: z.string().min(1),
  /** The words the exercise tests, as in Anki (for example "het gebouw"). */
  words: z.array(z.string()).optional(),
  /** Shown after the answer. */
  explanation: z.string().optional(),
  /** Overrides the skill of the set and of the type. */
  skill: skillSchema.optional(),
});
