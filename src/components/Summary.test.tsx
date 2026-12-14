import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Summary } from "./Summary";

afterEach(cleanup);

describe("Summary", () => {
  it("uses each mistake's promptLang instead of always setting Dutch", () => {
    const { container } = render(
      <Summary
        back={{ label: "All exercises", href: "#/sets" }}
        onRestart={() => {}}
        results={[
          {
            exerciseId: "1",
            type: "typed",
            ms: 1000,
            items: [
              { prompt: "the house", promptLang: "en", correct: false, given: "de huis", expected: "het huis" },
              { prompt: "___ kamer", correct: false, given: "het", expected: "de" },
            ],
          },
        ]}
      />,
    );
    const langs = [...container.querySelectorAll(".mistake-prompt")].map((el) => el.getAttribute("lang"));
    expect(langs).toEqual(["en", "nl"]);
  });
});
