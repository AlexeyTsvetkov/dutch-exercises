import { useState } from "react";
import { z } from "zod";
import { AudioPlayer } from "../components/AudioPlayer";
import { ChoiceList } from "../components/ChoiceList";
import { Feedback } from "../components/Feedback";
import { RichText } from "../components/RichText";
import { TextAnswer } from "../components/TextAnswer";
import { isAccentOnlyMismatch, isAccepted } from "./answers";
import { shuffled } from "./shuffle";
import { baseExercise, type ExerciseKind, type ExerciseViewProps, type ItemResult } from "./types";

const question = z
  .object({
    id: z.string().min(1),
    question: z.string().min(1),
    options: z.array(z.string().min(1)).min(2).max(4),
    answer: z.string().min(1),
    explanation: z.string().optional(),
    words: z.array(z.string()).optional(),
  })
  .refine((q) => q.options.includes(q.answer), { message: "answer must be one of the options", path: ["answer"] });

const schema = baseExercise
  .extend({
    type: z.literal("listening"),
    instruction: z.string().optional(),
    /** What the clip says. It is hidden until the learner has answered. */
    text: z.string().min(1),
    /** Questions about the clip (recognize). Without them, the learner types what they hear (produce). */
    questions: z.array(question).min(1).optional(),
    /** For dictation: other spellings to accept besides `text`. */
    alternatives: z.array(z.string().min(1)).optional(),
  })
  .refine((ex) => !(ex.questions && ex.alternatives), { message: "alternatives are only for dictation", path: ["alternatives"] });

export type ListeningExercise = z.infer<typeof schema>;

function ListeningView({ exercise, audio: src, onComplete }: ExerciseViewProps<ListeningExercise>) {
  const [options] = useState(() => exercise.questions?.map((q) => shuffled(q.options)) ?? []);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [typed, setTyped] = useState<string>();
  const questions = exercise.questions ?? [];
  const active = questions.findIndex((q) => answers[q.id] === undefined);
  const done = exercise.questions ? active === -1 : typed !== undefined;
  const dictationCorrect = typed !== undefined && isAccepted(typed, [exercise.text, ...(exercise.alternatives ?? [])]);

  const select = (id: string, option: string) => {
    const next = { ...answers, [id]: option };
    setAnswers(next);
    if (questions.every((q) => next[q.id] !== undefined)) {
      onComplete(
        questions.map(
          (q): ItemResult => ({
            part: q.id,
            prompt: q.question,
            correct: next[q.id] === q.answer,
            given: next[q.id],
            expected: q.answer,
            words: q.words,
            mode: "recognize",
          }),
        ),
      );
    }
  };

  const write = (value: string) => {
    setTyped(value);
    onComplete([
      {
        prompt: "Dictation",
        promptLang: "en",
        correct: isAccepted(value, [exercise.text, ...(exercise.alternatives ?? [])]),
        given: value,
        expected: exercise.text,
        words: exercise.words,
        mode: "produce",
      },
    ]);
  };

  return (
    <>
      <p className="instruction">{exercise.instruction ?? (exercise.questions ? "Listen and answer the questions." : "Listen and write what you hear.")}</p>
      {src ? <AudioPlayer src={src} /> : <p className="notice-bad">The audio for this exercise is missing. Run pnpm audio.</p>}
      {exercise.questions ? (
        <ol className="questions">
          {questions.map((q, i) => (
            <li key={q.id} className="question">
              <p className="question-text" lang="nl">
                <RichText text={q.question} />
              </p>
              <ChoiceList options={options[i]} answer={q.answer} selected={answers[q.id]} keyboard={i === active} onSelect={(o) => select(q.id, o)} />
              {answers[q.id] !== undefined && (
                <Feedback correct={answers[q.id] === q.answer} expected={q.answer} explanation={q.explanation} />
              )}
            </li>
          ))}
        </ol>
      ) : (
        <>
          <TextAnswer locked={typed !== undefined} correct={dictationCorrect} onSubmit={write} />
          {typed !== undefined && (
            <Feedback
              correct={dictationCorrect}
              title={
                !dictationCorrect && isAccentOnlyMismatch(typed, [exercise.text, ...(exercise.alternatives ?? [])])
                  ? "Almost — check the accents"
                  : undefined
              }
              expected={exercise.text}
              explanation={exercise.explanation}
            />
          )}
        </>
      )}
      {done && (
        <p className="transcript" lang="nl">
          <span className="transcript-label">You heard:</span> <RichText text={exercise.text} />
        </p>
      )}
    </>
  );
}

export const listeningKind: ExerciseKind<ListeningExercise> = {
  type: "listening",
  label: "Listening",
  skill: "listening",
  // The view sets the mode: questions recognize, dictation produces.
  mode: "recognize",
  schema,
  View: ListeningView,
  questionCount: (ex) => ex.questions?.length ?? 1,
  answerWords: (ex) => ex.questions?.map((q) => ({ id: `${ex.id}/${q.id}`, words: q.words })) ?? [ex],
  dutchText: (ex) => [ex.text, ...(ex.alternatives ?? []), ...(ex.questions ?? []).flatMap((q) => [q.question, ...q.options])],
};
