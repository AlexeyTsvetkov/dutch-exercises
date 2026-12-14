import { useCallback, useRef, useState } from "react";
import { z } from "zod";
import { ChoiceList } from "../components/ChoiceList";
import { Feedback } from "../components/Feedback";
import { Passage } from "../components/Passage";
import { RichText } from "../components/RichText";
import { Stopwatch } from "../components/Stopwatch";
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
    type: z.literal("reading"),
    /** What kind of text it is, as on the exam: "E-mail", "Brief", "Mededeling", "Advertentie". */
    label: z.string().optional(),
    title: z.string().optional(),
    /** The text. An empty line starts a new paragraph. */
    text: z.string().min(1),
    questions: z.array(question).min(1),
    /** New words with their meaning, shown under the text: { "de huurder": "tenant" }. */
    glossary: z.record(z.string(), z.string()).optional(),
    /** A suggested time, shown as a stopwatch. */
    timeLimitMinutes: z.number().positive().optional(),
  })
  .refine((ex) => new Set(ex.questions.map((q) => q.id)).size === ex.questions.length, {
    message: "question ids must be unique",
    path: ["questions"],
  });

export type ReadingExercise = z.infer<typeof schema>;

function ReadingView({ exercise, exam = false, onComplete }: ExerciseViewProps<ReadingExercise>) {
  const [options] = useState(() => exercise.questions.map((q) => shuffled(q.options)));
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const hasGlossary = Boolean(exercise.glossary && Object.keys(exercise.glossary).length > 0);
  const [hintsShown, setHintsShown] = useState(!exam);
  const lookupsRef = useRef(new Set<string>());
  const active = exercise.questions.findIndex((q) => answers[q.id] === undefined);
  const finished = active === -1;
  const showHints = hintsShown || finished;

  const recordLookup = useCallback((word: string) => {
    lookupsRef.current.add(word);
  }, []);

  const select = (questionId: string, option: string) => {
    const next = { ...answers, [questionId]: option };
    setAnswers(next);
    if (exercise.questions.every((q) => next[q.id] !== undefined)) {
      const lookups = [...lookupsRef.current];
      onComplete(
        exercise.questions.map(
          (q): ItemResult => ({
            part: q.id,
            prompt: q.question,
            correct: next[q.id] === q.answer,
            given: next[q.id],
            expected: q.answer,
            words: q.words,
          }),
        ),
        lookups.length ? { lookups } : undefined,
      );
    }
  };

  return (
    <>
      {(exercise.timeLimitMinutes || (exam && hasGlossary && !finished)) && (
        <div className="passage-bar">
          {exercise.timeLimitMinutes ? (
            <p className="instruction">
              Time <Stopwatch limitMinutes={exercise.timeLimitMinutes} stopped={finished} />
            </p>
          ) : (
            <span />
          )}
          {exam && hasGlossary && !finished && (
            <button
              type="button"
              className="passage-hints-toggle"
              aria-pressed={hintsShown}
              onClick={() => setHintsShown((v) => !v)}
            >
              {hintsShown ? "Hide word hints" : "Show word hints"}
            </button>
          )}
        </div>
      )}
      <Passage
        label={exercise.label}
        title={exercise.title}
        text={exercise.text}
        glossary={exercise.glossary}
        showHints={showHints}
        onLookup={recordLookup}
      />
      <ol className="questions">
        {exercise.questions.map((q, i) => {
          const selected = answers[q.id];
          return (
            <li key={q.id} className="question">
              <p className="question-text" lang="nl">
                <RichText text={q.question} />
              </p>
              <ChoiceList
                options={options[i]}
                answer={q.answer}
                selected={selected}
                keyboard={i === active}
                onSelect={(option) => select(q.id, option)}
              />
              {selected !== undefined && (
                <Feedback correct={selected === q.answer} expected={q.answer} explanation={q.explanation} />
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}

export const readingKind: ExerciseKind<ReadingExercise> = {
  type: "reading",
  label: "Reading",
  skill: "reading",
  mode: "recognize",
  schema,
  View: ReadingView,
  questionCount: (ex) => ex.questions.length,
  answerWords: (ex) => ex.questions.map((q) => ({ id: `${ex.id}/${q.id}`, words: q.words })),
  explainedWords: (ex) => Object.keys(ex.glossary ?? {}),
  dutchText: (ex) => [
    ...(ex.title ? [ex.title] : []),
    ex.text,
    ...ex.questions.flatMap((q) => [q.question, ...q.options]),
  ],
};
