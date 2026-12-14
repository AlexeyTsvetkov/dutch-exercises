import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseSet } from "../data/sets";
import { matchKind, type MatchExercise } from "./match";

afterEach(cleanup);

const set = (exercise: object) =>
  parseSet("sets/demo.json", { id: "demo", title: "Demo", created: "2026-12-14", exercises: [{ id: "1", type: "match", ...exercise }] });

describe("the match type", () => {
  it("takes pairs or groups, not both", () => {
    const pairs = [
      { left: "open", right: "dicht" },
      { left: "vol", right: "leeg" },
    ];
    const groups = [
      { name: "de", items: ["kamer"] },
      { name: "het", items: ["huis"] },
    ];
    expect(set({ pairs }).errors).toEqual([]);
    expect(set({ groups }).errors).toEqual([]);
    expect(set({ pairs, groups }).errors).toEqual(["sets/demo.json exercises.0 (match) pairs: give either pairs or groups"]);
  });

  it("has one answer per pair or per sorted word, with its word", () => {
    const exercise = set({
      groups: [
        { name: "de", items: [{ text: "kamer", word: "de kamer" }] },
        { name: "het", items: ["het huis"] },
      ],
    }).set!.exercises[0];
    expect(matchKind.questionCount!(exercise as never)).toBe(2);
    expect(matchKind.answerWords!(exercise as never)).toEqual([
      { id: "1/kamer", words: ["de kamer"] },
      { id: "1/het huis", words: ["het huis"] },
    ]);
  });

  it("lets the learner return and swap placed tiles in pairs mode", () => {
    const exercise = set({
      pairs: [
        { left: "open", right: "dicht", words: ["open"] },
        { left: "vol", right: "leeg", words: ["vol"] },
      ],
    }).set!.exercises[0] as MatchExercise;
    const onComplete = vi.fn();
    render(<matchKind.View exercise={exercise} onComplete={onComplete} />);

    // Place tiles into the wrong rows first.
    fireEvent.click(screen.getByRole("button", { name: "leeg" }));
    fireEvent.click(screen.getByRole("button", { name: "dicht" }));
    expect(screen.queryByRole("button", { name: "leeg" })).toBeNull();
    expect(screen.queryByRole("button", { name: "dicht" })).toBeNull();

    // Clicking both filled rows returns their tiles to the bank.
    fireEvent.click(screen.getByRole("button", { name: /open/ }));
    fireEvent.click(screen.getByRole("button", { name: /vol/ }));
    expect(screen.getByRole("button", { name: "leeg" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "dicht" })).toBeTruthy();

    // Now place them in the right rows (row 2 "vol" is active, then row 1 "open").
    fireEvent.click(screen.getByRole("button", { name: "leeg" }));
    fireEvent.click(screen.getByRole("button", { name: "dicht" }));
    fireEvent.click(screen.getByRole("button", { name: "Check" }));

    expect(onComplete).toHaveBeenCalledWith([
      expect.objectContaining({ correct: true, given: "dicht", expected: "dicht" }),
      expect.objectContaining({ correct: true, given: "leeg", expected: "leeg" }),
    ]);
  });
});
