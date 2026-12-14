import { describe, expect, it } from "vitest";
import { mergeAttempts, parseExport, type Attempt } from "./attempts";
import { activity, bySkill, skillScores, byType, daily, streak, lastBySet, overview, weakWords } from "./stats";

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

  it("lists words that are still wrong, and drops words that were fixed regardless of input order", () => {
    expect(weakWords([first, second]).map((w) => w.word)).toEqual(["het gebouw"]);
    expect(weakWords([second, first]).map((w) => w.word)).toEqual(["het gebouw"]);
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

  it("rejects other files and malformed attempts", () => {
    expect(() => parseExport({ hello: 1 })).toThrow("not a ZenDutch results file");
    expect(() => parseExport({ app: "oefenen", version: 1, exportedAt: "", attempts: [{ id: "bad" }] })).toThrow("not a ZenDutch results file");
    expect(parseExport({ app: "oefenen", version: 1, exportedAt: "", attempts: [first] })).toEqual([first]);
  });
});

describe("bySkill", () => {
  it("uses the recorded skill, or the type's for old results, and lists every skill", () => {
    const withSkill = attempt("c", "2026-12-13T10:00:00", [["typed", true]]);
    withSkill.exercises[0].skill = "grammar";
    const result = bySkill([first, withSkill]);
    expect(result.map((s) => s.skill)).toEqual(["reading", "listening", "writing", "grammar", "vocabulary"]);
    expect(result.find((s) => s.skill === "vocabulary")).toMatchObject({ answers: 2, correct: 1 });
    expect(result.find((s) => s.skill === "writing")).toMatchObject({ answers: 1, correct: 0 });
    expect(result.find((s) => s.skill === "grammar")).toMatchObject({ answers: 1, correct: 1 });
  });
});

describe("skillScores", () => {
  const today = new Date("2026-12-14T12:00:00");
  const reading = (id: string, date: string, correct: boolean[]) => {
    const a = attempt(id, date, correct.map((c) => ["reading", c] as [string, boolean]));
    for (const e of a.exercises) e.items[0].mode = "recognize";
    return a;
  };
  const score = (attempts: Attempt[], skill: string) => skillScores(attempts, today).find((s) => s.skill === skill)!;

  it("keeps one good exercise near the overall accuracy", () => {
    const vocabulary = attempt("v", "2026-12-14T10:00:00", Array.from({ length: 40 }, (_, i) => ["choice", i % 2 === 0] as [string, boolean]));
    const result = score([vocabulary, reading("r", "2026-12-14T10:00:00", [true, true, true])], "reading");
    expect(result.correct).toBe(3);
    // Overall 23/43 ≈ 0.53: (3 + 10 × 0.53) / 13 ≈ 0.64, far from 100%.
    expect(result.score).toBeCloseTo((3 + 10 * (23 / 43)) / 13, 2);
    expect(result.few).toBe(true);
  });

  it("follows the skill's own accuracy when it has many answers", () => {
    const many = reading("r", "2026-12-14T10:00:00", Array.from({ length: 200 }, (_, i) => i % 10 !== 0));
    expect(score([many], "reading").score).toBeCloseTo(0.9, 2);
    expect(score([many], "reading").few).toBe(false);
  });

  it("lets old answers count less", () => {
    const old = reading("o", "2026-10-01T10:00:00", Array(30).fill(false));
    const recent = reading("n", "2026-12-14T10:00:00", Array(30).fill(true));
    expect(score([old, recent], "reading").score).toBeGreaterThan(0.8);
  });

  it("counts a written answer double", () => {
    const chosen = attempt("c", "2026-12-14T12:00:00", [["choice", true]]);
    const written = attempt("w", "2026-12-14T12:00:00", [["typed", true]]);
    expect(score([chosen], "vocabulary").weight).toBeCloseTo(1, 2);
    expect(score([written], "writing").weight).toBeCloseTo(2, 2);
  });

  it("has no score for a skill without answers", () => {
    expect(score([first], "listening")).toMatchObject({ score: null, answers: 0, few: true });
  });
});

describe("streak", () => {
  const on = (...dates: string[]) => dates.map((date, i) => attempt(`s${i}`, `${date}T20:00:00`, [["choice", true]]));
  const today = new Date("2026-12-14T09:00:00");

  it("allows up to two rest days in a row", () => {
    expect(streak(on("2026-12-05", "2026-12-08", "2026-12-11", "2026-12-12"), today)).toEqual({
      days: 4,
      longest: 4,
      practisedToday: false,
      restLeft: 1,
    });
  });

  it("breaks after three rest days in a row, and keeps the longest", () => {
    const result = streak(on("2026-12-01", "2026-12-02", "2026-12-03", "2026-12-07", "2026-12-08"), new Date("2026-12-12T09:00:00"));
    expect(result).toMatchObject({ days: 0, longest: 3, restLeft: 0 });
  });

  it("counts today", () => {
    expect(streak(on("2026-12-13", "2026-12-14"), today)).toMatchObject({ days: 2, practisedToday: true, restLeft: 2 });
  });

  it("ignores future-dated attempts so restLeft stays bounded", () => {
    expect(streak(on("2026-12-13", "2026-12-16"), today)).toMatchObject({ days: 1, practisedToday: false, restLeft: 2 });
  });
});

describe("activity", () => {
  it("gives whole weeks from Monday, ending with this week", () => {
    const days = activity([first, second], new Date("2026-12-16T12:00:00"), 2);
    expect(days).toHaveLength(14);
    expect(days[0].date).toBe("2026-12-07");
    expect(days[13].date).toBe("2026-12-20");
    expect(days.find((d) => d.date === "2026-12-10")?.answers).toBe(3);
  });

  it("tracks ungraded writing submissions separately so active days still show up", () => {
    const writing: Attempt = {
      id: "w1",
      setId: "writing-01",
      setTitle: "Writing",
      startedAt: "2026-12-14T10:00:00",
      finishedAt: "2026-12-14T10:05:00",
      exercises: [
        {
          exerciseId: "1",
          type: "writing",
          skill: "writing",
          ms: 300_000,
          items: [{ prompt: "Write a message", correct: true, given: "Hallo.", expected: "", graded: false }],
        },
      ],
    };
    const days = activity([writing], new Date("2026-12-14T12:00:00"), 1);
    expect(days.find((d) => d.date === "2026-12-14")).toEqual({ date: "2026-12-14", answers: 0, correct: 0, written: 1 });
  });
});
