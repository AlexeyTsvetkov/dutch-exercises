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

const SEPARABLE_PREFIXES = ["terug", "over", "voor", "door", "aan", "bij", "mee", "toe", "uit", "weg", "af", "in", "na", "om", "op"];

function verbForms(word: string): string[] {
  const list = forms(word);
  // Common irregular Dutch stems where the regular rule does not apply (komen → kom/komt, staan → sta/staat, etc.).
  if (/(staan|gaan)$/.test(word)) {
    const stem = word.slice(0, -2);
    list.push(stem, stem + "t");
  } else if (/(doen|zien)$/.test(word)) {
    const stem = word.slice(0, -1);
    list.push(stem, stem + "t");
  } else if (word.endsWith("komen")) {
    const stem = word.slice(0, -2);
    list.push(stem, stem + "t");
  }
  return list;
}

/** Does the text contain the word, in one of its common forms? "het huis" matches "huizen", "opstaan" matches "sta ... op". */
export function usesWord(text: string, word: string): boolean {
  const tokens = new Set(splitWords(text.toLowerCase()));
  const parts = word.toLowerCase().replace(/^(de|het) /, "").split(" ");
  return parts.every((part) => {
    if (verbForms(part).some((form) => tokens.has(form))) return true;
    const prefix = SEPARABLE_PREFIXES.find((p) => part.startsWith(p) && part.length > p.length + 3);
    if (!prefix) return false;
    const rest = part.slice(prefix.length);
    return tokens.has(prefix) && verbForms(rest).some((form) => tokens.has(form));
  });
}

export function countSentences(text: string): number {
  return text.split(/[.!?]+/).filter((s) => s.trim().split(/\s+/).length >= 2).length;
}

function readDraft(key: string): string {
  try {
    return sessionStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function writeDraft(key: string, value: string) {
  try {
    if (value) sessionStorage.setItem(key, value);
    else sessionStorage.removeItem(key);
  } catch {
    // Private mode or full storage.
  }
}

function WritingView({ exercise, onComplete }: ExerciseViewProps<WritingExercise>) {
  const draftKey = `oefenen.writing.${exercise.id}`;
  const [text, setText] = useState(() => readDraft(draftKey));
  const [done, setDone] = useState(false);
  const count = countSentences(text);

  const update = (value: string) => {
    setText(value);
    writeDraft(draftKey, value);
  };

  const handIn = () => {
    setDone(true);
    writeDraft(draftKey, "");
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
        onChange={(event) => update(event.target.value)}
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
