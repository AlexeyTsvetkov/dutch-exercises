import { describe, expect, it } from "vitest";
import { annotateText, lookupSelection, splitSeparable } from "./lookup";

describe("splitSeparable", () => {
  it("splits common separable Dutch verbs", () => {
    expect(splitSeparable("uitnodigen")).toEqual({ prefix: "uit", rest: "nodigen" });
    expect(splitSeparable("meenemen")).toEqual({ prefix: "mee", rest: "nemen" });
    expect(splitSeparable("opstaan")).toEqual({ prefix: "op", rest: "staan" });
    expect(splitSeparable("overstappen")).toEqual({ prefix: "over", rest: "stappen" });
    expect(splitSeparable("de kamer")).toBeUndefined();
  });
});

describe("annotateText", () => {
  it("highlights inflected words and multi-word phrases from the glossary", () => {
    const { spans, matchedKeys } = annotateText("Beste collega's, de praktijk begint om half tien.", {
      beste: "dear",
      "de praktijk": "practice",
      "om half tien": "at 9:30",
    });
    const glossed = spans.filter((s) => s.gloss).map((s) => [s.text, s.gloss!.headword]);
    expect(glossed).toEqual([
      ["Beste", "beste"],
      ["praktijk", "de praktijk"],
      ["om half tien", "om half tien"],
    ]);
    expect([...matchedKeys].sort()).toEqual(["beste", "de praktijk", "om half tien"]);
  });

  it("co-highlights both halves of a split separable verb with the same linkId", () => {
    const { spans } = annotateText("Hij nodigt zijn nieuwe buren uit. Neem ook het document mee.", {
      uitnodigen: "to invite",
      meenemen: "to bring along",
    });
    const glossed = spans.filter((s) => s.gloss);
    expect(glossed.map((s) => [s.text, s.gloss!.headword, s.gloss!.splitNote])).toEqual([
      ["nodigt", "uitnodigen", "nodigt … uit"],
      ["uit", "uitnodigen", "nodigt … uit"],
      ["Neem", "meenemen", "neem … mee"],
      ["mee", "meenemen", "neem … mee"],
    ]);
    expect(glossed[0].gloss!.linkId).toBe(glossed[1].gloss!.linkId);
    expect(glossed[2].gloss!.linkId).toBe(glossed[3].gloss!.linkId);
    expect(glossed[0].gloss!.linkId).not.toBe(glossed[2].gloss!.linkId);
  });

  it("handles trailing prepositional phrases after a particle, 'te' infinitives, and ge- participles", () => {
    const { spans } = annotateText(
      "Hij nodigt haar uit voor het feest. Hij is uitgenodigd. Vergeet niet het formulier in te vullen. Hij heeft het ingevuld.",
      { uitnodigen: "to invite", invullen: "to fill in" },
    );
    expect(spans.filter((s) => s.gloss).map((s) => [s.text, s.gloss!.headword])).toEqual([
      ["nodigt", "uitnodigen"],
      ["uit", "uitnodigen"],
      ["uitgenodigd", "uitnodigen"],
      ["in te vullen", "invullen"],
      ["ingevuld", "invullen"],
    ]);
  });

  it("does not misclassify a preposition before a noun phrase as a split verb", () => {
    const { spans } = annotateText("Omar staat op het perron. Hij staat vroeg op.", { opstaan: "to get up" });
    const glossed = spans.filter((s) => s.gloss);
    // Only the second sentence ("staat vroeg op") should match, not "staat op het perron".
    expect(glossed.map((s) => s.text)).toEqual(["staat", "op"]);
    expect(glossed[0].gloss!.linkId).toBe(glossed[1].gloss!.linkId);
  });

  it("does not pair a verb and particle across different clauses", () => {
    const { spans } = annotateText("Hij staat hier, en de winkel is op.", { opstaan: "to get up" });
    expect(spans.filter((s) => s.gloss)).toEqual([]);
  });
});

describe("lookupSelection", () => {
  const dictionary = [
    { word: "meenemen", meaning: "to bring along" },
    { word: "nemen", meaning: "to take" },
    { word: "opstaan", meaning: "to get up" },
    { word: "staan", meaning: "to stand" },
    { word: "het gebouw", meaning: "the building" },
  ];

  it("resolves a split verb when selecting only the finite verb, only the particle, or the full span", () => {
    const clause = "Neem ook het document mee.";
    const fromVerb = lookupSelection({ selectedText: "Neem", clauseText: clause, dictionary });
    expect(fromVerb[0]).toMatchObject({ headword: "meenemen", meaning: "to bring along", splitNote: "neem … mee" });
    expect(fromVerb[1]).toMatchObject({ headword: "nemen", meaning: "to take" });

    const fromParticle = lookupSelection({ selectedText: "mee", clauseText: clause, dictionary });
    expect(fromParticle[0]).toMatchObject({ headword: "meenemen", meaning: "to bring along", splitNote: "neem … mee" });

    const fromSpan = lookupSelection({ selectedText: "Neem ook het document mee", clauseText: clause, dictionary });
    expect(fromSpan[0]).toMatchObject({ headword: "meenemen", meaning: "to bring along", splitNote: "neem … mee" });
  });

  it("does not falsely resolve 'staat op het perron' as opstaan", () => {
    const hits = lookupSelection({ selectedText: "staat", clauseText: "Omar staat op het perron.", dictionary });
    expect(hits.map((h) => h.headword)).toEqual(["staan"]);
  });

  it("matches inflected nouns and prioritizes glossary meanings over vocabulary", () => {
    const hits = lookupSelection({
      selectedText: "gebouwen",
      clauseText: "De gebouwen zijn hoog.",
      glossary: { "het gebouw": "office building" },
      dictionary,
    });
    expect(hits[0]).toMatchObject({ headword: "het gebouw", meaning: "office building", source: "glossary" });
  });
});
