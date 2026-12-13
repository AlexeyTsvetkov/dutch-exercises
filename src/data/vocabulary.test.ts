import { describe, expect, it } from "vitest";
import { forms, knownWords, unknownWords, words, parseSeenList } from "./vocabulary";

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

describe("parseSeenList", () => {
  it("reads the word, the first date and the form mark; a plain list works too", () => {
    expect(parseSeenList("het huis\t2026-11-09\nwerkt\t2026-11-10\tform\n# comment\nik\n")).toEqual([
      { word: "het huis", date: "2026-11-09", form: false },
      { word: "werkt", date: "2026-11-10", form: true },
      { word: "ik", date: "", form: false },
    ]);
  });
});
