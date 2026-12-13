import { RichText } from "./RichText";

interface Props {
  correct: boolean;
  /** The correct answer, shown when the learner was wrong. */
  expected?: string;
  explanation?: string;
  /** Replaces "Goed!" or "Niet goed", for example "3 van 4 goed". */
  title?: string;
}

export function Feedback({ correct, expected, explanation, title }: Props) {
  return (
    <div className={`feedback ${correct ? "feedback-good" : "feedback-bad"}`} role="status">
      <p className="feedback-title">{title ?? (correct ? "Goed!" : "Niet goed")}</p>
      {!correct && expected && (
        <p className="feedback-expected">
          Antwoord: <strong lang="nl">{expected}</strong>
        </p>
      )}
      {explanation && (
        <p className="feedback-explanation">
          <RichText text={explanation} />
        </p>
      )}
    </div>
  );
}
