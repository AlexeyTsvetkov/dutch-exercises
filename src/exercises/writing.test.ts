import { describe, expect, it } from "vitest";
import type { Attempt } from "../data/attempts";
import { overview } from "../data/stats";
import { wordProgress } from "../data/words";
import { countSentences, usesWord } from "./writing";

describe("free writing", () => {
  it("sees a word in its common forms, mid-sentence capitals, and separable verbs", () => {
    const text = "Ik woon in een groot huis. Wij koken samen. De huizen zijn duur.";
    expect(usesWord(text, "wonen")).toBe(true);
    expect(usesWord(text, "het huis")).toBe(true);
    expect(usesWord(text, "koken")).toBe(true);
    expect(usesWord(text, "de keuken")).toBe(false);
    expect(usesWord("Met vriendelijke groet,", "Met vriendelijke groet")).toBe(true);
    expect(usesWord("Ik kom Maandag terug.", "maandag")).toBe(true);
    expect(usesWord("Ik sta vroeg op.", "opstaan")).toBe(true);
    expect(usesWord("Hij stapt in Utrecht over.", "overstappen")).toBe(true);
    expect(usesWord("Ik kom om vijf uur aan.", "aankomen")).toBe(true);
  });

  it("counts sentences of two words or more", () => {
    expect(countSentences("Ik ben ziek. Ja. Ik kom morgen niet!")).toBe(2);
  });

  it("leaves texts out of the scores and the word levels", () => {
    const attempt: Attempt = {
      id: "a",
      setId: "writing-01",
      setTitle: "Writing",
      startedAt: "2026-12-14T10:00:00",
      finishedAt: "2026-12-14T10:05:00",
      exercises: [1, 2].map((n) => ({
        exerciseId: String(n),
        type: "writing",
        ms: 60_000,
        items: [{ prompt: "p", correct: true, given: "Ik ben ziek.", expected: "", words: ["ziek"], mode: "produce", graded: false }],
      })),
    };
    expect(overview([attempt])).toMatchObject({ answers: 0, attempts: 1, minutes: 2 });
    expect(wordProgress([attempt]).size).toBe(0);
  });
});
