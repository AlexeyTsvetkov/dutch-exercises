import { describe, expect, it } from "vitest";
import type { Attempt } from "./attempts";
import { parseSet, type ExerciseSet } from "./sets";
import { mixSet, recentPractice, todayMix } from "./today";

const typed = (id: string, word: string) => ({ id, type: "typed", prompt: word, answers: [word], words: [word] });
const set = (id: string, exercises: object[], skill?: string): ExerciseSet =>
  parseSet(`sets/${id}.json`, { id, title: id, created: "2026-12-01", skill, exercises }).set!;

const sets = [
  set("a", [typed("1", "het huis"), typed("2", "de kamer")]),
  set("b", [typed("1", "het huis"), typed("2", "de tafel")]),
  set("c", [typed("1", "de stoel")], "grammar"),
];

function answered(setId: string, exerciseId: string, word: string, correct: boolean, date: string): Attempt {
  return {
    id: `${setId}-${exerciseId}-${date}-${correct}`,
    setId,
    setTitle: setId,
    startedAt: `${date}T10:00:00`,
    finishedAt: `${date}T10:00:00`,
    exercises: [{ exerciseId, type: "typed", ms: 20_000, items: [{ prompt: word, correct, given: "x", expected: word, words: [word] }] }],
  };
}

const today = new Date("2026-12-14T09:00:00");
const ids = (mix: ReturnType<typeof todayMix>) => mix.map((m) => `${m.set.id}/${m.exercise.id}:${m.reason}`);

describe("todayMix", () => {
  it("starts with the least practised skill, then fills up with new exercises", () => {
    // Writing was practised yesterday, grammar not.
    const mix = todayMix(sets, [answered("a", "2", "de kamer", true, "2026-12-13")], today);
    expect(ids(mix)[0]).toBe("c/1:skill");
    expect(mix.slice(1).every((m) => m.reason === "new")).toBe(true);
  });

  it("brings a due word back in a new context, not the same exercise", () => {
    const mix = todayMix(sets, [answered("a", "1", "het huis", true, "2026-12-12")], today);
    expect(ids(mix)).toContain("b/1:due");
    expect(ids(mix).some((id) => id.startsWith("a/1:"))).toBe(false);
  });

  it("puts weak words before due words", () => {
    const attempts = [answered("b", "2", "de tafel", false, "2026-12-01"), answered("a", "1", "het huis", true, "2026-12-12")];
    const mix = todayMix(sets, attempts, today);
    expect(ids(mix).indexOf("b/2:weak")).toBeLessThan(ids(mix).indexOf("b/1:due"));
  });

  it("stays within the time budget", () => {
    expect(todayMix(sets, [], today, 45)).toHaveLength(2);
  });

  it("counts ungraded writing submissions in recent practice", () => {
    const writing: Attempt = {
      id: "w",
      setId: "writing-01",
      setTitle: "Writing",
      startedAt: "2026-12-13T10:00:00",
      finishedAt: "2026-12-13T10:05:00",
      exercises: [
        {
          exerciseId: "1",
          type: "writing",
          skill: "writing",
          ms: 60_000,
          items: [{ prompt: "Write", correct: true, given: "Ik kom morgen.", expected: "", graded: false }],
        },
      ],
    };
    expect(recentPractice([writing], today).get("writing")).toBe(1);
  });
});

describe("mixSet", () => {
  it("keeps each exercise's own set and skill", () => {
    const mix = mixSet(todayMix(sets, [answered("a", "2", "de kamer", true, "2026-12-13")], today));
    expect(mix.exercises[0]).toMatchObject({ id: "c/1", skill: "grammar", source: { setId: "c", exerciseId: "1" } });
  });
});
