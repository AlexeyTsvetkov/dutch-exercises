import { RichText } from "./RichText";

interface Props {
  correct: boolean;
  /** The correct answer, shown when the learner was wrong. */
  expected?: string;
  explanation?: string;
}

export function Feedback({ correct, expected, explanation }: Props) {
  return (
    <div className={`feedback ${correct ? "feedback-good" : "feedback-bad"}`} role="status">
      <p className="feedback-title">{correct ? "Correct" : "Not quite"}</p>
      {!correct && expected && (
        <p className="feedback-expected">
          Answer: <strong>{expected}</strong>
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
