import { useEffect, useRef, useState } from "react";
import type { ExerciseSet } from "../data/sets";
import { getKind } from "../exercises/registry";
import type { ItemResult } from "../exercises/types";
import { Button } from "./Button";
import { ProgressBar } from "./ProgressBar";
import { Summary } from "./Summary";

export interface ExerciseResult {
  exerciseId: string;
  type: string;
  items: ItemResult[];
}

interface Props {
  set: ExerciseSet;
  /** Called when the last exercise is answered. */
  onFinish?(results: ExerciseResult[]): void;
}

/** Shows the exercises of a set one by one, then a summary. */
export function Player({ set, onFinish }: Props) {
  const [round, setRound] = useState(0);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<ExerciseResult[]>([]);
  const continueRef = useRef<HTMLButtonElement>(null);

  const exercise = set.exercises[index];
  const done = results.length > index;
  const finished = index >= set.exercises.length;

  useEffect(() => {
    if (done) continueRef.current?.focus();
  }, [done]);

  if (finished) {
    return (
      <Summary
        set={set}
        results={results}
        onRestart={() => {
          setResults([]);
          setIndex(0);
          setRound((r) => r + 1);
        }}
      />
    );
  }

  const kind = getKind(exercise.type)!;
  const complete = (items: ItemResult[]) => {
    const next = [...results, { exerciseId: exercise.id, type: exercise.type, items }];
    setResults(next);
    if (next.length === set.exercises.length) onFinish?.(next);
  };

  return (
    <div className="player">
      <div className="player-progress">
        <ProgressBar value={index + (done ? 1 : 0)} max={set.exercises.length} />
        <span className="muted">
          {index + 1} / {set.exercises.length}
        </span>
      </div>
      <section className="card exercise" key={`${round}-${exercise.id}`}>
        <span className="badge">{kind.label}</span>
        <kind.View exercise={exercise} onComplete={complete} />
      </section>
      {done && (
        <div className="player-actions">
          <Button ref={continueRef} onClick={() => setIndex(index + 1)}>
            {index + 1 === set.exercises.length ? "See results" : "Continue"}
          </Button>
        </div>
      )}
    </div>
  );
}
