import { useEffect, useRef } from "react";
import { playAnswer } from "../sound";
import { RichText } from "./RichText";

interface Props {
  correct: boolean;
  /** The correct answer, shown when the learner was wrong. */
  expected?: string;
  explanation?: string;
  /** Replaces "Correct!" or "Not correct", for example "3 of 4 correct". */
  title?: string;
}

/** The result of a checked answer. It appears once per answer, so it also plays the answer sound. */
export function Feedback({ correct, expected, explanation, title }: Props) {
  // A ref, so that the sound plays once also when StrictMode runs the effect twice.
  const played = useRef(false);
  useEffect(() => {
    if (played.current) return;
    played.current = true;
    playAnswer(correct);
  }, [correct]);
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
