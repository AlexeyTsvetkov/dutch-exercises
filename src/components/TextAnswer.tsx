import { useState } from "react";
import { Button } from "./Button";

interface Props {
  /** Locks the field once the answer is checked. */
  locked: boolean;
  correct?: boolean;
  onSubmit(value: string): void;
  placeholder?: string;
}

export function TextAnswer({ locked, correct, onSubmit, placeholder = "Je antwoord" }: Props) {
  const [value, setValue] = useState("");
  const state = locked ? (correct ? "input-good" : "input-bad") : "";
  return (
    <form
      className="text-answer"
      onSubmit={(event) => {
        event.preventDefault();
        if (!locked && value.trim()) onSubmit(value);
      }}
    >
      <input
        className={`input ${state}`}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        readOnly={locked}
        placeholder={placeholder}
        autoFocus
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        lang="nl"
        aria-label="Answer"
      />
      {!locked && (
        <Button type="submit" disabled={!value.trim()}>
          Controleren
        </Button>
      )}
    </form>
  );
}
