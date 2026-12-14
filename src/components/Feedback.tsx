import { RichText } from "./RichText";

interface Props {
  correct: boolean;
  /** The correct answer, shown when the learner was wrong. */
  expected?: string;
  explanation?: string;
  /** Replaces "Correct!" or "Not correct", for example "3 of 4 correct". */
  title?: string;
}

export function Feedback({ correct, expected, explanation, title }: Props) {
  return (
    <div className={`feedback ${correct ? "feedback-good" : "feedback-bad"}`} role="status">
      <p className="feedback-title">{title ?? (correct ? "Correct!" : "Not correct")}</p>
      {!correct && expected && (
        <p className="feedback-expected">
          Answer: <strong lang="nl">{expected}</strong>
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
