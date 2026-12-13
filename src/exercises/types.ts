import type { ComponentType } from "react";
import { z } from "zod";
import { skillSchema, type Skill } from "../data/skills";

/** One scored answer. A multi-part exercise (a reading text) gives one per question. */
export interface ItemResult {
  /** The question id inside a multi-part exercise. */
  part?: string;
  /** The question as the learner saw it. */
  prompt: string;
  correct: boolean;
  given: string;
  expected: string;
  /** The words this answer tests, for the per-word statistics. */
  words?: string[];
}

export interface ExerciseViewProps<T> {
  exercise: T;
  /** Called once, when the learner has answered everything in the exercise. */
  onComplete(results: ItemResult[]): void;
}

/** An exercise type: how its JSON looks, how it is shown, and which Dutch it contains. */
export interface ExerciseKind<T extends { type: string } = { type: string }> {
  type: T["type"];
  /** A short Dutch name, shown above the exercise, for example "Kiezen". */
  label: string;
  /** The skill it trains, unless the exercise or its set says otherwise. */
  skill: Skill;
  schema: z.ZodType<T>;
  View: ComponentType<ExerciseViewProps<T>>;
  /** All Dutch text in the exercise, for the vocabulary check. */
  dutchText(exercise: T): string[];
  /** Words the exercise explains itself (a glossary). The vocabulary check accepts them. */
  explainedWords?(exercise: T): string[];
  /** How many answers the exercise asks for. One if not set. */
  questionCount?(exercise: T): number;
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
