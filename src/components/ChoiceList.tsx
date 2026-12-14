import { useEffect } from "react";

interface Props {
  options: string[];
  answer: string;
  /** The chosen option; the list is locked once it is set. */
  selected?: string;
  onSelect(option: string): void;
  /** Number keys 1–9 choose an option. Only one list on the page should listen. */
  keyboard?: boolean;
}

export function ChoiceList({ options, answer, selected, onSelect, keyboard = true }: Props) {
  const locked = selected !== undefined;

  useEffect(() => {
    if (!keyboard || locked) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      const index = Number(event.key) - 1;
      if (index >= 0 && index < options.length) onSelect(options[index]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keyboard, locked, options, onSelect]);

  return (
    <div className="choices">
      {options.map((option, i) => {
        let state = "";
        if (locked && option === answer) state = "choice-good";
        else if (locked && option === selected) state = "choice-bad";
        return (
          <button
            key={option}
            type="button"
            className={`choice ${state}`}
            disabled={locked}
            aria-pressed={option === selected}
            onClick={() => onSelect(option)}
          >
            <span className="choice-key" aria-hidden>
              {state === "choice-good" ? "✓" : state === "choice-bad" ? "✗" : i + 1}
            </span>
            <span lang="nl">{option}</span>
          </button>
        );
      })}
    </div>
  );
}
