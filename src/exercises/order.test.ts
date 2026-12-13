import { describe, expect, it } from "vitest";
import { makeTiles, orderKind } from "./order";

describe("order exercise", () => {
  const exercise = orderKind.schema.parse({ id: "1", type: "order", sentence: "Morgen ga ik naar huis." });

  it("makes tiles without the final punctuation and with a lower-case start", () => {
    expect(makeTiles(exercise).sort()).toEqual(["ga", "huis", "ik", "morgen", "naar"]);
  });

  it("never shows the tiles in the correct order", () => {
    let calls = 0;
    // The first shuffle keeps the order; makeTiles must try again.
    const random = () => (calls++ < 4 ? 0.999 : 0);
    expect(makeTiles(exercise, random).join(" ")).not.toBe("morgen ga ik naar huis");
  });

  it("checks that the chunks give the sentence", () => {
    const result = orderKind.schema.safeParse({ id: "1", type: "order", sentence: "Hoe laat is het?", chunks: ["hoe laat", "is", "het"] });
    expect(result.success).toBe(false);
  });
});
