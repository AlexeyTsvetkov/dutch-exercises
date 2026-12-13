import { describe, expect, it } from "vitest";
import { parseSet } from "../data/sets";
import { dialogueKind } from "./dialogue";

const set = (lines: object[]) =>
  parseSet("sets/demo.json", { id: "demo", title: "Demo", created: "2026-12-14", exercises: [{ id: "1", type: "dialogue", you: "U", lines }] });

describe("the dialogue type", () => {
  const said = { speaker: "A", text: "Hallo." };

  it("needs a turn for the learner, with options and an answer, or answers to type", () => {
    expect(set([said, said]).errors).toEqual(["sets/demo.json exercises.0 (dialogue) lines: the dialogue needs at least one turn for the learner"]);
    expect(set([said, { speaker: "U", options: ["a", "b"], answer: "c" }]).errors).not.toEqual([]);
    expect(set([said, { speaker: "U", options: ["a", "b"], answer: "a" }]).errors).toEqual([]);
    expect(set([said, { speaker: "U", answers: ["Ja."] }]).errors).toEqual([]);
  });

  it("counts one answer per turn", () => {
    const exercise = set([said, { speaker: "U", answers: ["Ja."], words: ["ja"] }, said, { speaker: "U", options: ["a", "b"], answer: "b" }]).set!.exercises[0];
    expect(dialogueKind.questionCount!(exercise as never)).toBe(2);
    expect(dialogueKind.answerWords!(exercise as never)).toEqual([
      { id: "1/1", words: ["ja"] },
      { id: "1/3", words: undefined },
    ]);
  });
});
