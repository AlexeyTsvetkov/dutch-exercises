import { describe, expect, it } from "vitest";
import { library } from "./library";
import { parseSet } from "./sets";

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

describe("the sets in the repository", () => {
  it("are all valid", () => {
    expect(library.errors).toEqual([]);
  });
});
