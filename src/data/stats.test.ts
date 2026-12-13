import { describe, expect, it } from "vitest";
import { mergeAttempts, parseExport, type Attempt } from "./attempts";
import { byType, daily, lastBySet, overview, weakWords } from "./stats";

function attempt(id: string, finishedAt: string, answers: [string, boolean, string[]?][], setId = "s"): Attempt {
  return {
    id,
    setId,
    setTitle: "Set",
    startedAt: finishedAt,
    finishedAt,
    exercises: answers.map(([type, correct, words], i) => ({
      exerciseId: String(i),
      type,
      ms: 30_000,
      items: [{ prompt: "p", correct, given: "g", expected: "e", words }],
    })),
  };
}

const first = attempt("a", "2026-12-10T10:00:00", [
  ["choice", true, ["het huis"]],
  ["choice", false, ["de kamer"]],
  ["typed", false, ["het gebouw"]],
]);
const second = attempt("b", "2026-12-12T10:00:00", [
  ["choice", true, ["het huis"]],
  ["choice", true, ["de kamer"]],
  ["typed", false, ["het gebouw"]],
]);

describe("stats", () => {
  it("sums up all attempts", () => {
    expect(overview([first, second])).toEqual({ attempts: 2, answers: 6, correct: 3, days: 2, minutes: 3 });
  });

  it("counts answers per day, with empty days", () => {
    const days = daily([first, second], new Date("2026-12-13T12:00:00"), 4);
    expect(days.map((d) => [d.date, d.answers])).toEqual([
      ["2026-12-10", 3],
      ["2026-12-11", 0],
      ["2026-12-12", 3],
      ["2026-12-13", 0],
    ]);
  });

  it("groups by exercise type", () => {
    expect(byType([first, second])).toEqual([
      { type: "choice", answers: 4, correct: 3 },
      { type: "typed", answers: 2, correct: 0 },
    ]);
  });

  it("lists words that are still wrong, and drops words that were fixed", () => {
    expect(weakWords([first, second]).map((w) => w.word)).toEqual(["het gebouw"]);
  });

  it("keeps the last score of each set", () => {
    const stat = lastBySet([second, first]).get("s");
    expect(stat).toMatchObject({ attempts: 2, correct: 2, answers: 3, lastAt: second.finishedAt });
  });
});

describe("export", () => {
  it("merges without duplicates", () => {
    expect(mergeAttempts([first], [first, second]).map((a) => a.id)).toEqual(["a", "b"]);
  });

  it("rejects other files", () => {
    expect(() => parseExport({ hello: 1 })).toThrow("not an Oefenen results file");
    expect(parseExport({ app: "oefenen", version: 1, exportedAt: "", attempts: [first] })).toEqual([first]);
  });
});
