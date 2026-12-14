import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseSet } from "../data/sets";
import { clozeKind, gapContext, parseCloze, type ClozeExercise } from "./cloze";

afterEach(cleanup);

describe("parseCloze", () => {
  it("splits text and gaps, with alternatives", () => {
    expect(parseCloze("Ik woon in een {{huis|woning}}. Het is {{groot}}")).toEqual([
      "Ik woon in een ",
      { gap: 0, answers: ["huis", "woning"] },
      ". Het is ",
      { gap: 1, answers: ["groot"] },
    ]);
  });

  it("gives the sentence around a gap, with the other gaps filled in", () => {
    const segments = parseCloze("Ik woon in een {{huis}}. Het is {{groot}} en {{mooi}}.");
    expect(gapContext(segments, 1)).toBe("Het is ___ en mooi.");
  });
});

describe("the cloze schema", () => {
  const set = (exercise: object) =>
    parseSet("sets/demo.json", { id: "demo", title: "Demo", created: "2026-12-14", exercises: [{ id: "1", type: "cloze", ...exercise }] });

  it("needs a gap, and one word and hint per gap", () => {
    expect(set({ text: "Geen gat." }).errors).toEqual(["sets/demo.json exercises.0 (cloze) text: the text needs at least one {{gap}}"]);
    expect(set({ text: "Een {{huis}}.", words: ["het huis", "de kamer"], hints: [] }).errors).toEqual([
      "sets/demo.json exercises.0 (cloze) words: words must have one entry per gap, in order",
      "sets/demo.json exercises.0 (cloze) hints: hints must have one entry per gap, in order",
    ]);
  });

  it("lets the learner target a specific gap in bank mode and sizes typed inputs for long hints", () => {
    const bankEx = set({ text: "Een {{huis}} en een {{kamer}}.", bank: true }).set!.exercises[0] as ClozeExercise;
    const onComplete = vi.fn();
    render(<clozeKind.View exercise={bankEx} onComplete={onComplete} />);

    // Select gap 2 first, place "kamer" there, then place "huis" into gap 1.
    fireEvent.click(screen.getByRole("button", { name: "Gap 2" }));
    fireEvent.click(screen.getByRole("button", { name: "kamer" }));
    fireEvent.click(screen.getByRole("button", { name: "huis" }));
    fireEvent.click(screen.getByRole("button", { name: "Check" }));

    expect(onComplete).toHaveBeenCalledWith([
      expect.objectContaining({ correct: true, given: "huis" }),
      expect.objectContaining({ correct: true, given: "kamer" }),
    ]);

    cleanup();
    const typedEx = set({ text: "Ik {{kom}} morgen.", hints: ["a long English hint"] }).set!.exercises[0] as ClozeExercise;
    render(<clozeKind.View exercise={typedEx} onComplete={vi.fn()} />);
    expect(Number(screen.getByRole("textbox", { name: "Gap 1" }).getAttribute("size"))).toBeGreaterThanOrEqual("a long English hint".length + 1);
  });
});
