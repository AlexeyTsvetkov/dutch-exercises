import { describe, expect, it } from "vitest";
import { parseSet } from "../data/sets";
import { listeningKind } from "./listening";

const set = (exercise: object) =>
  parseSet("sets/demo.json", { id: "demo", title: "Demo", created: "2026-12-14", exercises: [{ id: "1", type: "listening", ...exercise }] });

describe("the listening type", () => {
  it("is a dictation without questions: one answer, with the exercise's words", () => {
    const exercise = set({ text: "Ik ben ziek.", words: ["ziek"] }).set!.exercises[0];
    expect(listeningKind.questionCount!(exercise as never)).toBe(1);
    expect(listeningKind.answerWords!(exercise as never)).toMatchObject([{ id: "1", words: ["ziek"] }]);
  });

  it("does not take alternatives with questions", () => {
    const questions = [{ id: "q", question: "Wie?", options: ["a", "b"], answer: "a" }];
    expect(set({ text: "Tekst.", questions, alternatives: ["x"] }).errors).toEqual([
      "sets/demo.json exercises.0 (listening) alternatives: alternatives are only for dictation",
    ]);
  });
});
