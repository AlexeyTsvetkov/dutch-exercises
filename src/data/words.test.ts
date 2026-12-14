import { describe, expect, it } from "vitest";
import type { Attempt } from "./attempts";
import { levelCounts, wordGrowth, wordProgress } from "./words";

type Answer = [exerciseId: string, type: string, correct: boolean, words: string[]];

function attempt(setId: string, finishedAt: string, answers: Answer[]): Attempt {
  return {
    id: `${setId}-${finishedAt}`,
    setId,
    setTitle: setId,
    startedAt: finishedAt,
    finishedAt,
    exercises: answers.map(([exerciseId, type, correct, words]) => ({
      exerciseId,
      type,
      ms: 1000,
      items: [{ prompt: "p", correct, given: "g", expected: "e", words }],
    })),
  };
}

describe("wordProgress", () => {
  it("counts different contexts, not repeated answers", () => {
    const again = [attempt("a", "2026-12-10T10:00:00", [["1", "choice", true, ["het huis"]]])];
    again.push(attempt("a", "2026-12-11T10:00:00", [["1", "choice", true, ["het huis"]]]));
    expect(wordProgress(again).get("het huis")).toMatchObject({ recognized: 1, used: 0, level: "seen" });
  });

  it("makes a word recognized after 3 contexts, and used after writing it in 2", () => {
    const attempts = [
      attempt("a", "2026-12-10T10:00:00", [
        ["1", "choice", true, ["het huis"]],
        ["2", "reading", true, ["het huis"]],
      ]),
      attempt("b", "2026-12-11T10:00:00", [
        ["1", "typed", false, ["het huis"]],
        ["2", "typed", true, ["het huis"]],
      ]),
      attempt("c", "2026-12-12T10:00:00", [["1", "typed", true, ["het huis"]]]),
    ];
    expect(wordProgress(attempts).get("het huis")).toEqual({
      word: "het huis",
      recognized: 4,
      used: 2,
      level: "used",
      recognizedOn: "2026-12-11",
      usedOn: "2026-12-12",
    });
  });

  it("uses the mode an answer recorded over the mode of its type", () => {
    const a = attempt("a", "2026-12-10T10:00:00", [["1", "choice", true, ["de kamer"]], ["2", "choice", true, ["de kamer"]]]);
    for (const exercise of a.exercises) exercise.items[0].mode = "produce";
    expect(wordProgress([a]).get("de kamer")?.used).toBe(2);
  });
});

describe("levelCounts", () => {
  it("counts Anki words and tested words as seen, once", () => {
    const attempts = [
      attempt("a", "2026-12-10T10:00:00", [
        ["1", "typed", true, ["het huis"]],
        ["2", "typed", true, ["het huis"]],
      ]),
    ];
    expect(levelCounts(wordProgress(attempts), ["het huis", "de kamer"])).toEqual({ seen: 2, recognized: 1, used: 1 });
  });
});

describe("wordGrowth", () => {
  it("adds up the words per day, from the first Anki date to today", () => {
    const attempts = [
      attempt("a", "2026-12-11T10:00:00", [
        ["1", "typed", true, ["het huis"]],
        ["2", "typed", true, ["het huis"]],
        ["3", "typed", true, ["het huis"]],
      ]),
    ];
    const anki = [
      { word: "het huis", date: "2026-12-09" },
      { word: "de kamer", date: "2026-12-10" },
    ];
    expect(wordGrowth(wordProgress(attempts), anki, "2026-12-12")).toEqual([
      { date: "2026-12-09", seen: 1, recognized: 0, used: 0 },
      { date: "2026-12-10", seen: 2, recognized: 0, used: 0 },
      { date: "2026-12-11", seen: 2, recognized: 1, used: 1 },
      { date: "2026-12-12", seen: 2, recognized: 1, used: 1 },
    ]);
  });

  it("counts non-Anki words as seen when they reach used before recognized", () => {
    const attempts = [
      attempt("a", "2026-12-11T10:00:00", [
        ["1", "typed", true, ["de fiets"]],
        ["2", "typed", true, ["de fiets"]],
      ]),
    ];
    expect(wordGrowth(wordProgress(attempts), [], "2026-12-11")).toEqual([
      { date: "2026-12-11", seen: 1, recognized: 1, used: 1 },
    ]);
  });
});
