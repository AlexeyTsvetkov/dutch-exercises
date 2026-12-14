import { useState } from "react";
import { z } from "zod";
import { ChoiceList } from "../components/ChoiceList";
import { Feedback } from "../components/Feedback";
import { RichText } from "../components/RichText";
import { TextAnswer } from "../components/TextAnswer";
import { isAccentOnlyMismatch, isAccepted } from "./answers";
import { shuffled } from "./shuffle";
import { baseExercise, type ExerciseKind, type ExerciseViewProps, type ItemResult } from "./types";

const said = z.object({ speaker: z.string().min(1), text: z.string().min(1) });

/** A turn for the learner: choose a line (`options`), or type it (`answers`). */
const turn = z
  .object({
    speaker: z.string().min(1),
    options: z.array(z.string().min(1)).min(2).max(4).optional(),
    answer: z.string().min(1).optional(),
    answers: z.array(z.string().min(1)).min(1).optional(),
    hint: z.string().optional(),
    explanation: z.string().optional(),
    words: z.array(z.string()).optional(),
  })
  .refine((t) => (t.options ? Boolean(t.answer) && t.options.includes(t.answer!) && !t.answers : Boolean(t.answers) && !t.answer), {
    message: "a turn has options with an answer, or answers to type",
  });

const line = z.union([said, turn]);
type Line = z.infer<typeof line>;
type Turn = z.infer<typeof turn>;

const isTurn = (l: Line): l is Turn => !("text" in l);
/** The line as it is said: the answer of a turn. */
const lineText = (l: Line) => (isTurn(l) ? (l.answer ?? l.answers![0]) : l.text);

const schema = baseExercise
  .extend({
    type: z.literal("dialogue"),
    title: z.string().optional(),
    instruction: z.string().optional(),
    /** The speaker the learner plays; their lines are on the right. */
    you: z.string().min(1),
    lines: z.array(line).min(2),
  })
  .refine((ex) => ex.lines.some(isTurn), { message: "the dialogue needs at least one turn for the learner", path: ["lines"] });

export type DialogueExercise = z.infer<typeof schema>;

function DialogueView({ exercise, onComplete }: ExerciseViewProps<DialogueExercise>) {
  const [options] = useState(() => exercise.lines.map((l) => (isTurn(l) && l.options ? shuffled(l.options) : [])));
  const [given, setGiven] = useState<Record<number, string>>({});
  const turns = exercise.lines.flatMap((l, i) => (isTurn(l) ? [i] : []));
  const current = turns.find((i) => given[i] === undefined);
  // The conversation shows up to the turn the learner has to answer.
  const visible = exercise.lines.slice(0, current === undefined ? exercise.lines.length : current + 1);

  const correct = (i: number, value: string) => {
    const t = exercise.lines[i] as Turn;
    return t.options ? value === t.answer : isAccepted(value, t.answers!);
  };

  const answer = (i: number, value: string) => {
    const next = { ...given, [i]: value };
    setGiven(next);
    if (turns.every((t) => next[t] !== undefined)) {
      onComplete(
        turns.map((t): ItemResult => {
          const l = exercise.lines[t] as Turn;
          return {
            part: String(t),
            prompt: t > 0 ? lineText(exercise.lines[t - 1]) : (exercise.title ?? "Dialogue"),
            correct: correct(t, next[t]),
            given: next[t],
            expected: lineText(l),
            words: l.words,
            mode: l.options ? "recognize" : "produce",
          };
        }),
      );
    }
  };

  return (
    <>
      {exercise.instruction && <p className="instruction">{exercise.instruction}</p>}
      {exercise.title && <h2 className="passage-title">{exercise.title}</h2>}
      <ol className="dialogue">
        {visible.map((l, i) => {
          const mine = l.speaker === exercise.you;
          if (!isTurn(l) || given[i] !== undefined) {
            const ok = isTurn(l) ? correct(i, given[i]) : undefined;
            return (
              <li key={i} className={`bubble ${mine ? "bubble-mine" : ""}`}>
                <span className="bubble-speaker">{l.speaker}</span>
                <span lang="nl" className={ok === false ? "bubble-wrong" : ""}>
                  <RichText text={isTurn(l) ? given[i] : l.text} />
                </span>
                {isTurn(l) && (
                  <Feedback
                    correct={ok!}
                    title={!ok && l.answers && isAccentOnlyMismatch(given[i], l.answers) ? "Almost — check the accents" : undefined}
                    expected={ok ? undefined : lineText(l)}
                    explanation={l.explanation}
                  />
                )}
              </li>
            );
          }
          return (
            <li key={i} className="bubble bubble-mine bubble-open">
              <span className="bubble-speaker">{l.speaker}</span>
              {l.options ? (
                <ChoiceList options={options[i]} answer={l.answer!} onSelect={(option) => answer(i, option)} />
              ) : (
                <>
                  {l.hint && <span className="hint">{l.hint}</span>}
                  <TextAnswer locked={false} onSubmit={(value) => answer(i, value)} />
                </>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}

export const dialogueKind: ExerciseKind<DialogueExercise> = {
  type: "dialogue",
  label: "Dialogue",
  skill: "writing",
  // The view sets the mode per turn: choosing recognizes, typing produces.
  mode: "produce",
  schema,
  View: DialogueView,
  questionCount: (ex) => ex.lines.filter(isTurn).length,
  answerWords: (ex) => ex.lines.flatMap((l, i) => (isTurn(l) ? [{ id: `${ex.id}/${i}`, words: l.words }] : [])),
  dutchText: (ex) => [
    ...(ex.title ? [ex.title] : []),
    ...ex.lines.flatMap((l) => (isTurn(l) ? [...(l.options ?? []), ...(l.answers ?? [])] : [l.text])),
  ],
};
