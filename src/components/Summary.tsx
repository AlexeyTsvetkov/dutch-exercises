import { Button } from "./Button";
import { RichText } from "./RichText";
import type { AttemptExercise } from "../data/attempts";
import { scored } from "../exercises/types";

interface Props {
  results: AttemptExercise[];
  onRestart(): void;
  /** Where the secondary button goes. */
  back: { label: string; href: string };
}

export function Summary({ results, onRestart, back }: Props) {
  const items = scored(results.flatMap((r) => r.items));
  const written = results.flatMap((r) => r.items).length - items.length;
  const correct = items.filter((item) => item.correct).length;
  const mistakes = items.filter((item) => !item.correct);
  const percent = items.length ? Math.round((correct / items.length) * 100) : 0;

  return (
    <div className="summary">
      {items.length > 0 && (
        <section className="summary-score">
          <p className="score">
            {correct} / {items.length}
          </p>
          <p className="muted">{percent}% correct</p>
        </section>
      )}
      {written > 0 && (
        <p className="message">
          {written === 1 ? "Your text is saved." : `Your ${written} texts are saved.`} Export your results on the Results page, and your
          teacher reads them and makes the next exercises from your mistakes.
        </p>
      )}
      {mistakes.length > 0 && (
        <section>
          <h2 className="section-title">Mistakes</h2>
          <ul className="mistakes">
            {mistakes.map((item, i) => (
              <li key={i}>
                <span className="mistake-prompt" lang={item.promptLang ?? "nl"}>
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
        <a className="button button-secondary" href={back.href}>
          {back.label}
        </a>
        <Button onClick={onRestart}>Again</Button>
      </div>
    </div>
  );
}
