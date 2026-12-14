import { useState } from "react";
import { z } from "zod";
import { Button } from "../components/Button";
import { Feedback } from "../components/Feedback";
import { TileBank } from "../components/TileBank";
import { isAccepted } from "./answers";
import { shuffled } from "./shuffle";
import { baseExercise, type ExerciseKind, type ExerciseViewProps } from "./types";

const schema = baseExercise
  .extend({
    type: z.literal("order"),
    /** The correct sentence. Its words become the tiles; the final . or ? is not a tile. */
    sentence: z.string().min(1),
    /** Tiles of more than one word ("hoe laat"). Joined with spaces they must give the sentence. */
    chunks: z.array(z.string().min(1)).min(2).optional(),
    /** Other correct orders. */
    alternatives: z.array(z.string().min(1)).optional(),
    /** The meaning in English, shown as the prompt. */
    translation: z.string().optional(),
    instruction: z.string().optional(),
  })
  .refine((ex) => !ex.chunks || ex.chunks.join(" ") === stripFinal(ex.sentence), {
    message: "chunks joined with spaces must give the sentence without its final punctuation",
    path: ["chunks"],
  });

export type OrderExercise = z.infer<typeof schema>;

function stripFinal(sentence: string): string {
  return sentence.trim().replace(/[.!?]+$/, "");
}

/** The tiles in a new order, with the first letter in lower case, so it does not give the start away. */
export function makeTiles(exercise: OrderExercise, random = Math.random): string[] {
  const words = exercise.chunks ?? stripFinal(exercise.sentence).split(/\s+/);
  const tiles = words.map((word, i) => (i === 0 ? word.charAt(0).toLowerCase() + word.slice(1) : word));
  if (new Set(tiles).size < 2) return tiles;
  for (;;) {
    const result = shuffled(tiles, random);
    if (result.join(" ") !== tiles.join(" ")) return result;
  }
}

function OrderView({ exercise, onComplete }: ExerciseViewProps<OrderExercise>) {
  const [tiles] = useState(() => makeTiles(exercise));
  const [placed, setPlaced] = useState<number[]>([]);
  const [given, setGiven] = useState<string>();
  const accepted = [exercise.sentence, ...(exercise.alternatives ?? [])];
  const correct = given !== undefined && isAccepted(given, accepted);

  const check = () => {
    const sentence = placed.map((i) => tiles[i]).join(" ");
    setGiven(sentence);
    onComplete([
      {
        prompt: exercise.translation ?? "Put the words in order",
        promptLang: "en",
        correct: isAccepted(sentence, accepted),
        given: sentence,
        expected: exercise.sentence,
        words: exercise.words,
      },
    ]);
  };

  return (
    <>
      <p className="instruction">{exercise.instruction ?? "Put the words in order"}</p>
      {exercise.translation && (
        <p className="prompt" lang="en">
          {exercise.translation}
        </p>
      )}
      <TileBank tiles={tiles} placed={placed} onChange={setPlaced} locked={given !== undefined} correct={given === undefined ? undefined : correct} />
      {given === undefined ? (
        <div>
          <Button disabled={placed.length < tiles.length} onClick={check}>
            Check
          </Button>
        </div>
      ) : (
        <Feedback correct={correct} expected={exercise.sentence} explanation={exercise.explanation} />
      )}
    </>
  );
}

export const orderKind: ExerciseKind<OrderExercise> = {
  type: "order",
  label: "Word order",
  skill: "grammar",
  // The tiles give the words; ordering them shows you understand them, not that you can recall them.
  mode: "recognize",
  schema,
  View: OrderView,
  dutchText: (ex) => [ex.sentence, ...(ex.alternatives ?? [])],
};
