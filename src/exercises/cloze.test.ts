import { describe, expect, it } from "vitest";
import { parseSet } from "../data/sets";
import { gapContext, parseCloze } from "./cloze";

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
});
