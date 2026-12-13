import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RichText } from "./RichText";

describe("RichText", () => {
  it("renders gaps, bold and italic, and no HTML", () => {
    const { container } = render(<RichText text="___ huis: **het**, *zie* <b>x</b>" />);
    expect(container.innerHTML).toBe(
      '<span class="gap" aria-label="gap"></span> huis: <strong>het</strong>, <em>zie</em> &lt;b&gt;x&lt;/b&gt;',
    );
  });
});
