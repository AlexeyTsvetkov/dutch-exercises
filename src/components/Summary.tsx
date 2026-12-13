import type { ExerciseSet } from "../data/sets";
import { href } from "../router";
import { Button } from "./Button";
import { RichText } from "./RichText";
import type { AttemptExercise } from "../data/attempts";

interface Props {
  set: ExerciseSet;
  results: AttemptExercise[];
  onRestart(): void;
}

export function Summary({ set, results, onRestart }: Props) {
  const items = results.flatMap((r) => r.items);
  const correct = items.filter((item) => item.correct).length;
  const mistakes = items.filter((item) => !item.correct);
  const percent = items.length ? Math.round((correct / items.length) * 100) : 0;

  return (
    <div className="summary">
      <section className="card summary-score">
        <p className="muted">{set.title}</p>
        <p className="score">
          {correct} / {items.length}
        </p>
        <p className="muted">{percent}% correct</p>
      </section>
      {mistakes.length > 0 && (
        <section className="card">
          <h2 className="section-title">To look at again</h2>
          <ul className="mistakes">
            {mistakes.map((item, i) => (
              <li key={i}>
                <span className="mistake-prompt" lang="nl">
                  <RichText text={item.prompt} />
                </span>
                <span className="mistake-answers">
                  <span className="mistake-given">{item.given}</span>
                  <span className="mistake-expected">{item.expected}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="player-actions">
        <a className="button button-secondary" href={href({ page: "home" })}>
          All sets
        </a>
        <Button onClick={onRestart}>Practice again</Button>
      </div>
    </div>
  );
}
