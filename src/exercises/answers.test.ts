import { describe, expect, it } from "vitest";
import { isAccepted, normalizeAnswer } from "./answers";

describe("answers", () => {
  it("ignores case, spaces and final punctuation", () => {
    expect(normalizeAnswer("  Ik  ben MOE. ")).toBe("ik ben moe");
    expect(isAccepted("ik ben moe", ["Ik ben moe."])).toBe(true);
  });

  it("treats curly and straight apostrophes the same", () => {
    expect(isAccepted("’s avonds", ["'s avonds"])).toBe(true);
  });

  it("keeps accents", () => {
    expect(isAccepted("een", ["één"])).toBe(false);
  });
});
