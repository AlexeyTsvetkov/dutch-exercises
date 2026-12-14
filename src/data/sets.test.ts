import { describe, expect, it } from "vitest";
import { library } from "./library";
import { exerciseSkill, parseSet, setSkill } from "./sets";
import type { Skill } from "./skills";

const valid = {
  id: "demo",
  title: "Demo",
  created: "2026-12-13",
  exercises: [
    { id: "1", type: "choice", prompt: "___ huis", options: ["de", "het"], answer: "het" },
    { id: "2", type: "typed", prompt: "the house", promptLang: "en", answers: ["het huis"] },
  ],
};

describe("parseSet", () => {
  it("accepts a valid set", () => {
    const result = parseSet("sets/demo.json", valid);
    expect(result.errors).toEqual([]);
    expect(result.set?.exercises).toHaveLength(2);
  });

  it("reports problems with the file and the path", () => {
    const broken = {
      ...valid,
      exercises: [
        { id: "1", type: "choice", prompt: "___ huis", options: ["de", "het"], answer: "een" },
        { id: "1", type: "unknown" },
      ],
    };
    expect(parseSet("sets/demo.json", broken).errors).toEqual([
      "sets/demo.json exercises.0 (choice) answer: answer must be one of the options",
      "sets/demo.json exercises.1 (unknown): duplicate id \"1\"",
      "sets/demo.json exercises.1 (unknown): unknown type",
    ]);
  });

  it("requires the id to match the file name", () => {
    expect(parseSet("sets/other.json", valid).errors).toEqual([
      'sets/other.json: id "demo" must match the file name "other"',
    ]);
  });
});

describe("skills", () => {
  const set = (skill?: Skill) => parseSet("sets/demo.json", {
    id: "demo",
    title: "Demo",
    created: "2026-12-14",
    skill,
    exercises: [
      { id: "1", type: "reading", text: "Tekst.", questions: [1, 2, 3].map((n) => ({ id: `q${n}`, question: "Vraag?", options: ["a", "b"], answer: "a" })) },
      { id: "2", type: "typed", prompt: "huis", answers: ["het huis"], skill: "vocabulary" },
      { id: "3", type: "typed", prompt: "kamer", answers: ["de kamer"] },
    ],
  }).set!;

  it("takes the exercise's skill, then the set's, then the type's", () => {
    const [reading, vocab, typed] = set().exercises;
    expect([exerciseSkill(set(), reading), exerciseSkill(set(), vocab), exerciseSkill(set(), typed)]).toEqual(["reading", "vocabulary", "writing"]);
    expect(exerciseSkill(set("grammar"), typed)).toBe("grammar");
  });

  it("lists a set under the skill of most of its answers", () => {
    expect(setSkill(set())).toBe("reading");
    expect(setSkill(set("grammar"))).toBe("grammar");
  });
});

describe("the sets in the repository", () => {
  it("are all valid", () => {
    expect(library.errors).toEqual([]);
  });

  it("keep listening exercises classified as listening even in mixed sets", () => {
    const listening = library.sets.flatMap((set) =>
      set.exercises.filter((ex) => ex.type === "listening").map((ex) => ({ id: `${set.id}/${ex.id}`, skill: exerciseSkill(set, ex) })),
    );
    expect(listening.length).toBeGreaterThan(0);
    for (const item of listening) expect(item.skill, item.id).toBe("listening");
  });
});
