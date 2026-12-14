import { useEffect, useRef, useState } from "react";
import type { Attempt, AttemptExercise } from "../data/attempts";
import { audioUrl } from "../data/audio";
import { exerciseSkill, type ExerciseSet } from "../data/sets";
import { getKind } from "../exercises/registry";
import type { CompleteMeta, ItemResult } from "../exercises/types";
import { Button } from "./Button";
import { href } from "../router";
import { ProgressBar } from "./ProgressBar";
import { Summary } from "./Summary";

interface Props {
  set: ExerciseSet;
  /** Called when the last exercise is answered. */
  onFinish?(attempt: Attempt): void;
  /** Replaces the default "replay this set" behaviour of the summary's Again button. */
  onRestart?(): void;
  /** The way out after the summary. The list of sets if not given. */
  back?: { label: string; href: string };
}

/** Shows the exercises of a set one by one, then a summary. */
export function Player({ set, onFinish, onRestart, back = { label: "All exercises", href: href({ page: "library" }) } }: Props) {
  const [round, setRound] = useState(0);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<AttemptExercise[]>([]);
  const continueRef = useRef<HTMLButtonElement>(null);
  const startedAt = useRef(0);
  const shownAt = useRef(0);

  const exercise = set.exercises[index];
  const done = results.length > index;
  const finished = index >= set.exercises.length;

  useEffect(() => {
    if (done) continueRef.current?.focus();
  }, [done]);

  useEffect(() => {
    startedAt.current = Date.now();
  }, [round]);

  useEffect(() => {
    shownAt.current = Date.now();
  }, [index, round]);

  if (finished) {
    return (
      <Summary
        back={back}
        results={results}
        onRestart={
          onRestart ??
          (() => {
            setResults([]);
            setIndex(0);
            setRound((r) => r + 1);
          })
        }
      />
    );
  }

  const kind = getKind(exercise.type)!;
  const complete = (items: ItemResult[], meta?: CompleteMeta) => {
    const ms = Date.now() - shownAt.current;
    const withMode = items.map((item) => ({ ...item, mode: item.mode ?? kind.mode }));
    const source = exercise.source;
    const next = [
      ...results,
      {
        exerciseId: source?.exerciseId ?? exercise.id,
        setId: source?.setId,
        type: exercise.type,
        skill: exerciseSkill(set, exercise),
        ms,
        items: withMode,
        ...(meta?.lookups?.length ? { lookups: meta.lookups } : {}),
      },
    ];
    setResults(next);
    if (next.length === set.exercises.length) {
      onFinish?.({
        id: crypto.randomUUID(),
        setId: set.id,
        setTitle: set.title,
        startedAt: new Date(startedAt.current).toISOString(),
        finishedAt: new Date().toISOString(),
        exercises: next,
      });
    }
  };

  return (
    <div className="player">
      <div className="player-progress">
        <ProgressBar value={index + (done ? 1 : 0)} max={set.exercises.length} />
        <span className="muted">
          {index + 1} / {set.exercises.length}
        </span>
      </div>
      <section className="exercise" key={`${round}-${exercise.id}`}>
        <span className="exercise-kind">{kind.label}</span>
        <kind.View
          exercise={exercise}
          audio={audioUrl(exercise.source?.setId ?? set.id, exercise.source?.exerciseId ?? exercise.id)}
          exam={set.tags.includes("exam") || Boolean(exercise.source?.exam)}
          onComplete={complete}
        />
      </section>
      {done && (
        <div className="player-actions">
          <Button ref={continueRef} onClick={() => setIndex(index + 1)}>
            {index + 1 === set.exercises.length ? "See the score" : "Next"}
          </Button>
        </div>
      )}
    </div>
  );
}
