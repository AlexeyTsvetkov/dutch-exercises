import { useState } from "react";
import { z } from "zod";
import { Button } from "../components/Button";
import { Feedback } from "../components/Feedback";
import { shuffled } from "./shuffle";
import { baseExercise, type ExerciseKind, type ExerciseViewProps, type ItemResult } from "./types";

/** A word to sort. `word` is the tested word as in Anki, when the text differs ("huis" sorted under "het"). */
const item = z.union([z.string().min(1), z.object({ text: z.string().min(1), word: z.string().min(1) })]);

const schema = baseExercise
  .extend({
    type: z.literal("match"),
    instruction: z.string().optional(),
    /** Pairs: each left item gets one right item. The right items are shuffled. */
    pairs: z
      .array(z.object({ left: z.string().min(1), right: z.string().min(1), words: z.array(z.string()).optional() }))
      .min(2)
      .max(8)
      .optional(),
    /** Groups: each item goes into one group. */
    groups: z
      .array(z.object({ name: z.string().min(1), items: z.array(item).min(1) }))
      .min(2)
      .max(4)
      .optional(),
  })
  .refine((ex) => Boolean(ex.pairs) !== Boolean(ex.groups), { message: "give either pairs or groups", path: ["pairs"] })
  .refine((ex) => !ex.pairs || new Set(ex.pairs.map((p) => p.right)).size === ex.pairs.length, {
    message: "right items must be unique",
    path: ["pairs"],
  });

export type MatchExercise = z.infer<typeof schema>;

interface Slot {
  /** What the learner sees: the left item, or the word to sort. */
  label: string;
  answer: string;
  words?: string[];
}

/** Both modes are the same task: give each slot one tile. For pairs the slots are the left items; for groups, the words. */
function slotsOf(ex: MatchExercise): { slots: Slot[]; tiles: string[]; grouped: boolean } {
  if (ex.pairs) {
    return { slots: ex.pairs.map((p) => ({ label: p.left, answer: p.right, words: p.words })), tiles: ex.pairs.map((p) => p.right), grouped: false };
  }
  const slots = ex.groups!.flatMap((g) =>
    g.items.map((i) => (typeof i === "string" ? { label: i, answer: g.name, words: [i] } : { label: i.text, answer: g.name, words: [i.word] })),
  );
  return { slots, tiles: ex.groups!.map((g) => g.name), grouped: true };
}

function MatchView({ exercise, onComplete }: ExerciseViewProps<MatchExercise>) {
  const [{ slots, tiles, grouped }] = useState(() => {
    const parts = slotsOf(exercise);
    // Pairs: the right side is shuffled. Groups: the words are shuffled, the groups keep their order.
    return parts.grouped ? { ...parts, slots: shuffled(parts.slots) } : { ...parts, tiles: shuffled(parts.tiles) };
  });
  const [chosen, setChosen] = useState<(string | undefined)[]>(() => slots.map(() => undefined));
  const [active, setActive] = useState(0);
  const [checked, setChecked] = useState(false);
  const done = chosen.every((c) => c !== undefined);
  const correctCount = slots.filter((s, i) => chosen[i] === s.answer).length;

  const choose = (tile: string) => {
    const next = chosen.map((c, i) => (i === active ? tile : c));
    setChosen(next);
    const empty = next.findIndex((c, i) => c === undefined && i > active);
    setActive(empty !== -1 ? empty : next.indexOf(undefined) !== -1 ? next.indexOf(undefined) : active);
  };

  const check = () => {
    setChecked(true);
    onComplete(
      slots.map(
        (s, i): ItemResult => ({
          part: String(i + 1),
          prompt: grouped ? `${s.label} → ?` : `${s.label} … ?`,
          correct: chosen[i] === s.answer,
          given: chosen[i] ?? "",
          expected: s.answer,
          words: s.words,
        }),
      ),
    );
  };

  const selectRow = (i: number) => {
    // In pairs mode, a placed tile leaves the bank; clicking a filled row returns it so pairs can be swapped.
    if (!grouped && chosen[i] !== undefined) setChosen(chosen.map((c, idx) => (idx === i ? undefined : c)));
    setActive(i);
  };

  // In pairs mode a used tile leaves the bank; groups can be chosen again and again.
  const free = grouped ? tiles : tiles.filter((t) => !chosen.includes(t));

  return (
    <>
      <p className="instruction">{exercise.instruction ?? (grouped ? "Which group does each word go in?" : "Which ones go together?")}</p>
      <ol className="match">
        {slots.map((s, i) => {
          const state = checked ? (chosen[i] === s.answer ? "match-good" : "match-bad") : i === active ? "match-active" : "";
          return (
            <li key={i}>
              <button type="button" className={`match-row ${state}`} disabled={checked} onClick={() => selectRow(i)}>
                <span className="match-left" lang="nl">
                  {s.label}
                </span>
                <span className="match-right" lang="nl">
                  {chosen[i] ?? "…"}
                  {checked && chosen[i] !== s.answer && <span className="match-fix"> {s.answer}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {!checked && (
        <div className="tile-bank" aria-label="Choose">
          {free.map((tile) => (
            <button key={tile} type="button" className="tile" lang="nl" onClick={() => choose(tile)}>
              {tile}
            </button>
          ))}
        </div>
      )}
      {!checked ? (
        <div>
          <Button disabled={!done} onClick={check}>
            Check
          </Button>
        </div>
      ) : (
        <Feedback
          correct={correctCount === slots.length}
          title={correctCount === slots.length ? undefined : `${correctCount} of ${slots.length} correct`}
          explanation={exercise.explanation}
        />
      )}
    </>
  );
}

export const matchKind: ExerciseKind<MatchExercise> = {
  type: "match",
  label: "Match",
  skill: "vocabulary",
  mode: "recognize",
  schema,
  View: MatchView,
  questionCount: (ex) => slotsOf(ex).slots.length,
  answerWords: (ex) => slotsOf(ex).slots.map((s) => ({ id: `${ex.id}/${s.label}`, words: s.words })),
  dutchText: (ex) => {
    const { slots, tiles } = slotsOf(ex);
    return [...slots.map((s) => s.label), ...tiles];
  },
};
