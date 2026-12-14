import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChoiceList } from "./ChoiceList";

afterEach(cleanup);

describe("ChoiceList", () => {
  it("selects options with number keys but ignores modifier shortcuts and text fields", () => {
    const onSelect = vi.fn();
    render(
      <>
        <textarea aria-label="notes" />
        <ChoiceList options={["de", "het"]} answer="het" onSelect={onSelect} />
      </>,
    );

    fireEvent.keyDown(window, { key: "1", metaKey: true });
    fireEvent.keyDown(window, { key: "1", ctrlKey: true });
    fireEvent.keyDown(window, { key: "1", altKey: true });
    fireEvent.keyDown(document.querySelector("textarea")!, { key: "1" });
    expect(onSelect).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: "2" });
    expect(onSelect).toHaveBeenCalledWith("het");
  });
});
