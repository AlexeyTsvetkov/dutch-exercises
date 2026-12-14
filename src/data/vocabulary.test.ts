import { describe, expect, it } from "vitest";
import coreData from "../../vocab/core.json";
import seenData from "../../vocab/seen.json";
import { forms, knownWords, parseCoreWords, parseSeenWords, unknownWords, words } from "./vocabulary";

describe("vocabulary", () => {
  it("splits words and skips names inside a sentence", () => {
    expect(words("Morgen gaat Tom naar Utrecht. Ik ben moe.")).toEqual(["morgen", "gaat", "naar", "ik", "ben", "moe"]);
    expect(words("'s Avonds lees ik.")).toEqual(["s", "avonds", "lees", "ik"]);
  });

  it("knows common forms", () => {
    expect(forms("werken")).toEqual(expect.arrayContaining(["werk", "werkt"]));
    expect(forms("zitten")).toEqual(expect.arrayContaining(["zit"]));
    expect(forms("maken")).toEqual(expect.arrayContaining(["maak", "maakt"]));
    expect(forms("lezen")).toEqual(expect.arrayContaining(["lees", "leest"]));
    expect(forms("groot")).toEqual(expect.arrayContaining(["grote", "groter"]));
    expect(forms("volwassene")).toEqual(expect.arrayContaining(["volwassenen"]));
  });

  it("lists the words that are not known", () => {
    const known = knownWords(["de vergadering", "beginnen", "morgen", "om"]);
    expect([...unknownWords(["De vergadering begint morgen om half negen."], known)]).toEqual([
      ["half", 1],
      ["negen", 1],
    ]);
  });
});

describe("vocab JSON schemas", () => {
  it("parses valid seen and core lists, defaulting form to false and preserving meaning", () => {
    expect(
      parseSeenWords([
        { word: "het huis", date: "2026-11-09", meaning: "the house" },
        { word: "werkt", date: "2026-11-10", form: true },
      ]),
    ).toEqual([
      { word: "het huis", date: "2026-11-09", meaning: "the house", form: false },
      { word: "werkt", date: "2026-11-10", form: true },
    ]);
    expect(parseCoreWords([{ word: "ik", meaning: "I" }])).toEqual([{ word: "ik", meaning: "I" }]);
  });

  it("rejects invalid dates, empty words, and duplicates", () => {
    expect(() => parseSeenWords([{ word: "het huis", date: "not-a-date" }])).toThrow("vocab/seen.json");
    expect(() =>
      parseSeenWords([
        { word: "het huis", date: "2026-11-09" },
        { word: "het huis", date: "2026-11-10" },
      ]),
    ).toThrow("words must be unique");
    expect(() => parseCoreWords([{ word: "" }])).toThrow("vocab/core.json");
  });

  it("validates vocab/seen.json and vocab/core.json in the repository", () => {
    expect(parseSeenWords(seenData).length).toBeGreaterThan(0);
    expect(parseCoreWords(coreData).length).toBeGreaterThan(0);
  });
});
