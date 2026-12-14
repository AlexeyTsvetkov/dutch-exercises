import { useState } from "react";
import { z } from "zod";
import { Button } from "../components/Button";
import { RichText } from "../components/RichText";
import { forms, words as splitWords } from "../data/vocabulary";
import { baseExercise, type ExerciseKind, type ExerciseViewProps } from "./types";

const schema = baseExercise.extend({
  type: z.literal("writing"),
  /** The situation, in English or simple Dutch. */
  prompt: z.string().min(1),
  promptLang: z.enum(["nl", "en"]).default("en"),
  /** Words to use, as in Anki. They are also the exercise's `words`. */
  use: z.array(z.string().min(1)).min(1),
  /** How many sentences to write, about. */
  sentences: z.number().int().positive().default(3),
  /** A model answer, shown after the learner hands the text in. */
  example: z.string().optional(),
});

export type WritingExercise = z.infer<typeof schema>;

/** Does the text contain the word, in one of its common forms? "het huis" matches "huizen" too. */
export function usesWord(text: string, word: string): boolean {
  const tokens = new Set(splitWords(text.replace(/^./, (c) => c.toLowerCase())));
  const parts = word.toLowerCase().replace(/^(de|het) /, "").split(" ");
  return parts.every((part) => forms(part).some((form) => tokens.has(form)));
}

export function countSentences(text: string): number {
  return text.split(/[.!?]+/).filter((s) => s.trim().split(/\s+/).length >= 2).length;
}

function WritingView({ exercise, onComplete }: ExerciseViewProps<WritingExercise>) {
  const [text, setText] = useState("");
  const [done, setDone] = useState(false);
  const count = countSentences(text);

  const handIn = () => {
    setDone(true);
    onComplete([
      {
        prompt: exercise.prompt,
        promptLang: exercise.promptLang,
        correct: true,
        given: text.trim(),
        expected: exercise.example ?? "",
        words: exercise.use,
        mode: "produce",
        graded: false,
      },
    ]);
  };

  return (
    <>
      <p className="prompt prompt-small" lang={exercise.promptLang}>
        <RichText text={exercise.prompt} />
      </p>
      <ul className="use-words" aria-label="Use these words">
        {exercise.use.map((word) => {
          const used = usesWord(text, word);
          return (
            <li key={word} className={used ? "use-done" : ""} lang="nl">
              <span aria-hidden>{used ? "✓" : "○"}</span> {word}
            </li>
          );
        })}
      </ul>
      <textarea
        className="input writing"
        value={text}
        readOnly={done}
        rows={6}
        lang="nl"
        spellCheck={false}
        autoFocus
        aria-label="Your text"
        placeholder="Write here…"
        onChange={(event) => setText(event.target.value)}
      />
      <p className="muted writing-count">
        {count} / {exercise.sentences} sentences
      </p>
      {!done ? (
        <div>
          <Button disabled={count === 0} onClick={handIn}>
            Submit
          </Button>
        </div>
      ) : (
        exercise.example && (
          <div className="transcript" lang="nl">
            <p className="transcript-label">An example</p>
            {exercise.example.split("\n").map((line, i) => (
              <span key={i}>
                {i > 0 && <br />}
                <RichText text={line} />
              </span>
            ))}
          </div>
        )
      )}
    </>
  );
}

export const writingKind: ExerciseKind<WritingExercise> = {
  type: "writing",
  label: "Writing",
  skill: "writing",
  mode: "produce",
  schema,
  View: WritingView,
  answerWords: (ex) => [{ id: ex.id, words: ex.use }],
  dutchText: (ex) => [...(ex.promptLang === "nl" ? [ex.prompt] : []), ...ex.use, ...(ex.example ? [ex.example] : [])],
};
