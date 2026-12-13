import { href } from "../router";
import { Button } from "./Button";
import { RichText } from "./RichText";
import type { AttemptExercise } from "../data/attempts";

interface Props {
  results: AttemptExercise[];
  onRestart(): void;
}

export function Summary({ results, onRestart }: Props) {
  const items = results.flatMap((r) => r.items);
  const correct = items.filter((item) => item.correct).length;
  const mistakes = items.filter((item) => !item.correct);
  const percent = items.length ? Math.round((correct / items.length) * 100) : 0;

  return (
    <div className="summary">
      <section className="summary-score">
        <p className="score">
          {correct} / {items.length}
        </p>
        <p className="muted">{percent}% goed</p>
      </section>
      {mistakes.length > 0 && (
        <section>
          <h2 className="section-title">Fouten</h2>
          <ul className="mistakes">
            {mistakes.map((item, i) => (
              <li key={i}>
                <span className="mistake-prompt" lang="nl">
                  <RichText text={item.prompt} />
                </span>
                <span className="mistake-answers" lang="nl">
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
          Alle oefeningen
        </a>
        <Button onClick={onRestart}>Opnieuw</Button>
      </div>
    </div>
  );
}
