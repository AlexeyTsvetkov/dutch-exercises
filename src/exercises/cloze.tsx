import { Fragment, useState } from "react";
import { z } from "zod";
import { Button } from "../components/Button";
import { Feedback } from "../components/Feedback";
import { RichText } from "../components/RichText";
import { isAccepted } from "./answers";
import { shuffled } from "./shuffle";
import { baseExercise, type ExerciseKind, type ExerciseViewProps, type ItemResult } from "./types";

const GAP = /\{\{([^}]+)\}\}/g;

export type Segment = string | { gap: number; answers: string[] };

/** Splits a text with `{{huis}}` or `{{huis|woning}}` gaps into text and gaps. */
export function parseCloze(text: string): Segment[] {
  const segments: Segment[] = [];
  let last = 0;
  let gap = 0;
  for (const match of text.matchAll(GAP)) {
    if (match.index > last) segments.push(text.slice(last, match.index));
    segments.push({ gap: gap++, answers: match[1].split("|").map((a) => a.trim()) });
    last = match.index + match[0].length;
  }
  if (last < text.length) segments.push(text.slice(last));
  return segments;
}

function gapsOf(segments: Segment[]) {
  return segments.filter((s) => typeof s !== "string");
}

/** The sentence around a gap, with that gap as ___ and the others filled in: the prompt in the summary. */
export function gapContext(segments: Segment[], gap: number): string {
  const text = segments.map((s) => (typeof s === "string" ? s : s.gap === gap ? "___" : s.answers[0])).join("");
  return text.split(/(?<=[.!?])\s+|\n+/).find((sentence) => sentence.includes("___"))?.trim() ?? text;
}

const schema = baseExercise
  .extend({
    type: z.literal("cloze"),
    title: z.string().optional(),
    instruction: z.string().optional(),
    /** The text. `{{huis}}` is a gap, `{{huis|woning}}` accepts both. An empty line starts a paragraph. */
    text: z.string().min(1),
    /** Show the answers as tiles to place (recognize), instead of fields to type (produce). */
    bank: z.boolean().default(false),
    /** Extra wrong tiles for the bank. */
    distractors: z.array(z.string().min(1)).optional(),
    /** One hint per gap, shown in the empty field, for example the English word or the infinitive. */
    hints: z.array(z.string()).optional(),
  })
  .refine((ex) => gapsOf(parseCloze(ex.text)).length > 0, { message: "the text needs at least one {{gap}}", path: ["text"] })
  .refine((ex) => !ex.words || ex.words.length === gapsOf(parseCloze(ex.text)).length, {
    message: "words must have one entry per gap, in order",
    path: ["words"],
  })
  .refine((ex) => !ex.hints || ex.hints.length === gapsOf(parseCloze(ex.text)).length, {
    message: "hints must have one entry per gap, in order",
    path: ["hints"],
  });

export type ClozeExercise = z.infer<typeof schema>;

function ClozeView({ exercise, onComplete }: ExerciseViewProps<ClozeExercise>) {
  const [segments] = useState(() => parseCloze(exercise.text));
  const gaps = gapsOf(segments);
  const [tiles] = useState(() => (exercise.bank ? shuffled([...gaps.map((g) => g.answers[0]), ...(exercise.distractors ?? [])]) : []));
  const [typed, setTyped] = useState(() => gaps.map(() => ""));
  const [placed, setPlaced] = useState<(number | undefined)[]>(() => gaps.map(() => undefined));
  const [active, setActive] = useState(0);
  const [checked, setChecked] = useState(false);

  const value = (gap: number) => (exercise.bank ? (placed[gap] === undefined ? "" : tiles[placed[gap]!]) : typed[gap]);
  const correct = (gap: number) => isAccepted(value(gap), gaps[gap].answers);
  const complete = gaps.every((g) => value(g.gap).trim() !== "");
  const allCorrect = checked && gaps.every((g) => correct(g.gap));

  const check = () => {
    setChecked(true);
    onComplete(
      gaps.map(
        (g): ItemResult => ({
          part: `gap${g.gap + 1}`,
          prompt: gapContext(segments, g.gap),
          correct: correct(g.gap),
          given: value(g.gap),
          expected: g.answers[0],
          words: exercise.words ? [exercise.words[g.gap]] : undefined,
          mode: exercise.bank ? "recognize" : "produce",
        }),
      ),
    );
  };

  const place = (tile: number) => {
    const target = placed[active] === undefined ? active : placed.indexOf(undefined);
    if (target === -1) return;
    const next = placed.map((p, i) => (i === target ? tile : p));
    setPlaced(next);
    const after = next.findIndex((p, i) => p === undefined && i > target);
    setActive(after !== -1 ? after : next.indexOf(undefined) !== -1 ? next.indexOf(undefined) : target);
  };

  const selectGap = (gap: number) => {
    if (placed[gap] !== undefined) setPlaced(placed.map((p, i) => (i === gap ? undefined : p)));
    setActive(gap);
  };

  const renderGap = (gap: number) => {
    const state = checked ? (correct(gap) ? "cloze-good" : "cloze-bad") : exercise.bank && gap === active ? "cloze-active" : "";
    const fix = checked && !correct(gap) && <span className="cloze-fix">{gaps[gap].answers[0]}</span>;
    if (exercise.bank) {
      return (
        <>
          <button
            type="button"
            className={`cloze-slot ${state}`}
            disabled={checked}
            aria-label={`Gap ${gap + 1}`}
            onClick={() => selectGap(gap)}
          >
            {value(gap) || " "}
          </button>
          {fix}
        </>
      );
    }
    return (
      <>
        <input
          className={`cloze-input ${state}`}
          value={typed[gap]}
          readOnly={checked}
          size={Math.max(4, exercise.hints?.[gap]?.length ?? 0, ...gaps[gap].answers.map((a) => a.length)) + 1}
          autoFocus={gap === 0}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label={`Gap ${gap + 1}`}
          placeholder={exercise.hints?.[gap]}
          onChange={(event) => setTyped(typed.map((t, i) => (i === gap ? event.target.value : t)))}
        />
        {fix}
      </>
    );
  };

  return (
    <>
      <p className="instruction">{exercise.instruction ?? (exercise.bank ? "Put the words in the text." : "Fill in the words.")}</p>
      <form
        className="cloze"
        onSubmit={(event) => {
          event.preventDefault();
          if (!checked && complete) check();
        }}
      >
        <div className="cloze-text" lang="nl">
          {exercise.title && <h2 className="passage-title">{exercise.title}</h2>}
          {splitParagraphs(segments).map((paragraph, p) => (
            <p key={p}>
              {paragraph.map((s, i) => (
                <Fragment key={i}>{typeof s === "string" ? <RichText text={s} /> : renderGap(s.gap)}</Fragment>
              ))}
            </p>
          ))}
        </div>
        {exercise.bank && !checked && (
          <div className="tile-bank" aria-label="Words">
            {tiles.map((tile, i) =>
              placed.includes(i) ? null : (
                <button key={i} type="button" className="tile" lang="nl" onClick={() => place(i)}>
                  {tile}
                </button>
              ),
            )}
          </div>
        )}
        {!checked && (
          <div>
            <Button type="submit" disabled={!complete}>
              Check
            </Button>
          </div>
        )}
      </form>
      {checked && (
        <Feedback
          correct={allCorrect}
          title={allCorrect ? undefined : `${gaps.filter((g) => correct(g.gap)).length} of ${gaps.length} correct`}
          explanation={exercise.explanation}
        />
      )}
    </>
  );
}

/** Splits the segments at empty lines, so the text keeps its paragraphs. */
function splitParagraphs(segments: Segment[]): Segment[][] {
  const paragraphs: Segment[][] = [[]];
  for (const s of segments) {
    if (typeof s !== "string") {
      paragraphs[paragraphs.length - 1].push(s);
      continue;
    }
    s.split(/\n\s*\n/).forEach((part, i) => {
      if (i > 0) paragraphs.push([]);
      if (part) paragraphs[paragraphs.length - 1].push(part);
    });
  }
  return paragraphs;
}

export const clozeKind: ExerciseKind<ClozeExercise> = {
  type: "cloze",
  label: "Fill in",
  skill: "vocabulary",
  // The view sets the mode per answer: the bank recognizes, typing produces.
  mode: "produce",
  schema,
  View: ClozeView,
  questionCount: (ex) => gapsOf(parseCloze(ex.text)).length,
  answerWords: (ex) => gapsOf(parseCloze(ex.text)).map((g) => ({ id: `${ex.id}/gap${g.gap + 1}`, words: ex.words && [ex.words[g.gap]] })),
  dutchText: (ex) => [
    ...(ex.title ? [ex.title] : []),
    ex.text.replace(GAP, (_, answers: string) => answers.replace(/\|/g, " ")),
    ...(ex.distractors ?? []),
  ],
};
