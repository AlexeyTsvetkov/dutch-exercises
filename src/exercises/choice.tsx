import { useState } from "react";
import { z } from "zod";
import { ChoiceList } from "../components/ChoiceList";
import { Feedback } from "../components/Feedback";
import { RichText } from "../components/RichText";
import { shuffled } from "./shuffle";
import { baseExercise, type ExerciseKind, type ExerciseViewProps } from "./types";

const schema = baseExercise
  .extend({
    type: z.literal("choice"),
    /** The question. `___` marks a gap. */
    prompt: z.string().min(1),
    /** An instruction above the prompt, for example "Choose the article". */
    instruction: z.string().optional(),
    options: z.array(z.string().min(1)).min(2).max(6),
    answer: z.string().min(1),
    /** Keep the order of the options (for de/het, or numbers). */
    keepOrder: z.boolean().optional(),
  })
  .refine((ex) => ex.options.includes(ex.answer), { message: "answer must be one of the options", path: ["answer"] })
  .refine((ex) => new Set(ex.options).size === ex.options.length, { message: "options must be unique", path: ["options"] });

export type ChoiceExercise = z.infer<typeof schema>;

function ChoiceView({ exercise, onComplete }: ExerciseViewProps<ChoiceExercise>) {
  const [options] = useState(() => (exercise.keepOrder ? exercise.options : shuffled(exercise.options)));
  const [selected, setSelected] = useState<string>();
  const correct = selected === exercise.answer;

  const select = (option: string) => {
    setSelected(option);
    onComplete([{ prompt: exercise.prompt, correct: option === exercise.answer, given: option, expected: exercise.answer, words: exercise.words }]);
  };

  return (
    <>
      {exercise.instruction && <p className="instruction">{exercise.instruction}</p>}
      <p className="prompt" lang="nl">
        <RichText text={exercise.prompt} />
      </p>
      <ChoiceList options={options} answer={exercise.answer} selected={selected} onSelect={select} />
      {selected !== undefined && <Feedback correct={correct} expected={exercise.answer} explanation={exercise.explanation} />}
    </>
  );
}

export const choiceKind: ExerciseKind<ChoiceExercise> = {
  type: "choice",
  label: "Kiezen",
  skill: "vocabulary",
  mode: "recognize",
  schema,
  View: ChoiceView,
  dutchText: (ex) => [ex.prompt, ...ex.options],
};
