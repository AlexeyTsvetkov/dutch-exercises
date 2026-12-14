import { describe, expect, it } from "vitest";
import { isAccentOnlyMismatch, isAccepted, normalizeAnswer } from "./answers";

describe("answers", () => {
  it("ignores case, spaces and final punctuation", () => {
    expect(normalizeAnswer("  Ik  ben MOE. ")).toBe("ik ben moe");
    expect(isAccepted("ik ben moe", ["Ik ben moe."])).toBe(true);
  });

  it("treats curly and straight apostrophes the same", () => {
    expect(isAccepted("’s avonds", ["'s avonds"])).toBe(true);
  });

  it("keeps accents and detects accent-only mismatches", () => {
    expect(isAccepted("een", ["één"])).toBe(false);
    expect(isAccentOnlyMismatch("een", ["één"])).toBe(true);
    expect(isAccentOnlyMismatch("cafe", ["café"])).toBe(true);
    expect(isAccentOnlyMismatch("één", ["één"])).toBe(false);
    expect(isAccentOnlyMismatch("twee", ["één"])).toBe(false);
  });
});
