import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AudioPlayer } from "./AudioPlayer";

afterEach(cleanup);

describe("AudioPlayer", () => {
  it("stops when clicked while playing and supports Alt+R / Alt+S shortcuts", () => {
    const { container } = render(<AudioPlayer src="/clip.mp3" />);
    const audio = container.querySelector("audio")!;
    const play = vi.spyOn(audio, "play").mockImplementation(() => {
      fireEvent.play(audio);
      return Promise.resolve();
    });
    const pause = vi.spyOn(audio, "pause").mockImplementation(() => {
      fireEvent.pause(audio);
    });

    fireEvent.click(screen.getByRole("button", { name: "Listen" }));
    expect(play).toHaveBeenCalledTimes(1);
    expect(audio.playbackRate).toBe(1);

    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(pause).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { code: "KeyS", altKey: true });
    expect(play).toHaveBeenCalledTimes(2);
    expect(audio.playbackRate).toBe(0.75);

    fireEvent.keyDown(window, { code: "KeyR", altKey: true });
    expect(play).toHaveBeenCalledTimes(3);
    expect(audio.playbackRate).toBe(1);
  });

  it("shows an alert when playback fails", async () => {
    const { container } = render(<AudioPlayer src="/clip.mp3" />);
    const audio = container.querySelector("audio")!;
    vi.spyOn(audio, "play").mockRejectedValue(new Error("decode error"));

    fireEvent.click(screen.getByRole("button", { name: "Listen" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Could not play audio.");
  });
});
