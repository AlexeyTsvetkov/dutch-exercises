import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Passage } from "./Passage";

afterEach(cleanup);

describe("Passage word lookup", () => {
  it("co-highlights both halves of a split separable verb on hover and reports the lookup", () => {
    const onLookup = vi.fn();
    const { container } = render(
      <Passage text="Hij nodigt zijn buren uit." glossary={{ uitnodigen: "to invite" }} onLookup={onLookup} />,
    );

    const words = container.querySelectorAll<HTMLElement>(".gloss-word");
    expect([...words].map((el) => el.textContent)).toEqual(["nodigt", "uit"]);

    fireEvent.mouseEnter(words[0]);
    expect(words[0].classList.contains("gloss-word-active")).toBe(true);
    expect(words[1].classList.contains("gloss-word-active")).toBe(true);

    const tooltip = screen.getByRole("tooltip");
    expect(tooltip.textContent).toContain("uitnodigen");
    expect(tooltip.textContent).toContain("nodigt … uit");
    expect(tooltip.textContent).toContain("to invite");
    expect(onLookup).toHaveBeenCalledWith("uitnodigen");
  });

  it("hides inline highlights when showHints is false (exam mode)", () => {
    const { container } = render(
      <Passage text="De praktijk is gesloten." glossary={{ "de praktijk": "doctor's practice" }} showHints={false} />,
    );
    expect(container.querySelectorAll(".gloss-word")).toHaveLength(0);
  });

  it("looks up selected known words and detects split verbs in the sentence", () => {
    const onLookup = vi.fn();
    const { container } = render(<Passage text="Neem ook het document mee." onLookup={onLookup} />);
    const paragraph = container.querySelector("p")!;
    const textNode = paragraph.firstChild!;

    const range = document.createRange();
    range.setStart(textNode, 0);
    range.setEnd(textNode, 4); // "Neem"
    const sel = window.getSelection()!;
    sel.removeAllRanges();
    sel.addRange(range);

    fireEvent.mouseUp(paragraph);
    const trigger = screen.getByRole("button", { name: "Look up" });
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Word lookup" });
    expect(dialog.textContent).toContain("meenemen");
    expect(dialog.textContent).toContain("neem … mee");
    expect(onLookup).toHaveBeenCalledWith("meenemen");
    sel.removeAllRanges();
  });
});
