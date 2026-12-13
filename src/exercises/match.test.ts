import { describe, expect, it } from "vitest";
import { parseSet } from "../data/sets";
import { matchKind } from "./match";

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
});
