import { useState } from "react";
import { z } from "zod";
import { Feedback } from "../components/Feedback";
import { RichText } from "../components/RichText";
import { TextAnswer } from "../components/TextAnswer";
import { isAccentOnlyMismatch, isAccepted } from "./answers";
import { baseExercise, type ExerciseKind, type ExerciseViewProps } from "./types";

const schema = baseExercise.extend({
  type: z.literal("typed"),
  /** The question: an English sentence to translate, or a Dutch sentence with `___`. */
  prompt: z.string().min(1),
  /** For example "Translate into Dutch" or "Fill in the verb". */
  instruction: z.string().optional(),
  /** Is the prompt Dutch? Then it counts for the vocabulary check. */
  promptLang: z.enum(["nl", "en"]).default("nl"),
  /** All accepted answers. The first one is shown as the correct answer. */
  answers: z.array(z.string().min(1)).min(1),
  hint: z.string().optional(),
});

export type TypedExercise = z.infer<typeof schema>;

function TypedView({ exercise, onComplete }: ExerciseViewProps<TypedExercise>) {
  const [given, setGiven] = useState<string>();
  const correct = given !== undefined && isAccepted(given, exercise.answers);

  const submit = (value: string) => {
    setGiven(value);
    const ok = isAccepted(value, exercise.answers);
    onComplete([{ prompt: exercise.prompt, promptLang: exercise.promptLang, correct: ok, given: value, expected: exercise.answers[0], words: exercise.words }]);
  };

  return (
    <>
      {exercise.instruction && <p className="instruction">{exercise.instruction}</p>}
      <p className="prompt" lang={exercise.promptLang}>
        <RichText text={exercise.prompt} />
      </p>
      {exercise.hint && <p className="hint">{exercise.hint}</p>}
      <TextAnswer locked={given !== undefined} correct={correct} onSubmit={submit} />
      {given !== undefined && (
        <Feedback
          correct={correct}
          title={!correct && isAccentOnlyMismatch(given, exercise.answers) ? "Almost — check the accents" : undefined}
          expected={exercise.answers[0]}
          explanation={exercise.explanation}
        />
      )}
    </>
  );
}

export const typedKind: ExerciseKind<TypedExercise> = {
  type: "typed",
  label: "Typing",
  skill: "writing",
  mode: "produce",
  schema,
  View: TypedView,
  dutchText: (ex) => [...(ex.promptLang === "nl" ? [ex.prompt] : []), ...ex.answers],
};
